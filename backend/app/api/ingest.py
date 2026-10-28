"""Email bill import: an automation (the team's n8n Gmail → Gemini workflow) posts the extracted fields here.

- Auth: a per-user integration token (`Authorization: Bearer cl_...`), created in Settings, stored as a SHA-256.
- Nothing reaches the footprint automatically. Each bill lands in a review queue; the user confirms (optionally
  correcting the fields) and only then is it saved as a MEASURED electricity reading, like Bill scan (DECISIONS 45).
- Only the extracted fields are sent. The PDF never reaches CampusLedger.
- The same Gmail message twice, or a bill matching one already queued/confirmed, is reported as a duplicate.
"""
import hashlib
import json
import re
import secrets
import time
from datetime import date
from typing import Any, Optional

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field
from sqlmodel import select

from app.ai.bill_scan import validate_fields
from app.auth import Principal, current_user
from app.db import ImportedBill, IngestToken, MonthlyRecord, User, session
from app.engine.personal import ElectricityInput, PersonalInputs

router = APIRouter(prefix="/api")
SOURCE_LABEL = {"n8n-gmail": "email import (n8n)"}


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _num(x: Any) -> Optional[float]:
    """'1,234.5', '₹ 980', 412 → float; anything else → None (never guessed)."""
    if x is None or isinstance(x, bool):
        return None
    if isinstance(x, (int, float)):
        return float(x)
    s = re.sub(r"[^\d.\-]", "", str(x))
    try:
        return float(s) if s not in ("", ".", "-") else None
    except ValueError:
        return None


def _day(x: Any) -> str:
    try:
        return date.fromisoformat(str(x)[:10]).isoformat()
    except ValueError:
        return ""


# ---------- token management (signed-in user) ----------

@router.get("/me/integrations")
def integration_status(who: Principal = Depends(current_user)) -> dict:
    with session() as s:
        tok = s.exec(select(IngestToken).where(IngestToken.user_id == who.user_id)).first()
        pending = len(s.exec(select(ImportedBill).where(ImportedBill.profile_id == who.profile_id,
                                                        ImportedBill.status == "pending")).all())
    return {"connected": tok is not None, "created_at": tok.created_at if tok else None,
            "last_used_at": tok.last_used_at if tok else None, "pending": pending,
            "endpoint": "/api/ingest/electricity-bill"}


@router.post("/me/integrations/token")
def create_token(who: Principal = Depends(current_user)) -> dict:
    """Create (or replace) the user's integration token. The raw token is returned only this once."""
    raw = "cl_" + secrets.token_urlsafe(32)
    with session() as s:
        for old in s.exec(select(IngestToken).where(IngestToken.user_id == who.user_id)):
            s.delete(old)
        s.add(IngestToken(user_id=who.user_id, token_hash=_hash(raw), created_at=time.time()))
        s.commit()
    return {"token": raw, "note": "Copy it now; it is not shown again. Creating a new one disconnects the old one."}


@router.delete("/me/integrations/token")
def revoke_token(who: Principal = Depends(current_user)) -> dict:
    with session() as s:
        for old in s.exec(select(IngestToken).where(IngestToken.user_id == who.user_id)):
            s.delete(old)
        s.commit()
    return {"revoked": True}


# ---------- the automation's endpoint ----------

class BillIn(BaseModel):
    """The workflow's fields (Gemini prompt keys), plus where the bill came from. Values may be strings or null."""
    provider: Optional[Any] = None
    billing_period_start: Optional[Any] = None
    billing_period_end: Optional[Any] = None
    consumption_kwh: Optional[Any] = None
    bill_amount: Optional[Any] = None
    source: str = Field(default="n8n-gmail", max_length=40)
    source_ref: str = Field(default="", max_length=200)      # Gmail message id


def _token_user(authorization: Optional[str]) -> User:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Send 'Authorization: Bearer <CampusLedger integration token>'.")
    with session() as s:
        tok = s.exec(select(IngestToken).where(IngestToken.token_hash == _hash(authorization[7:].strip()))).first()
        if tok is None:
            raise HTTPException(status_code=401, detail="Unknown or revoked integration token. Create a new one in Settings.")
        tok.last_used_at = time.time()
        s.add(tok)
        s.commit()
        return s.get(User, tok.user_id)


@router.post("/ingest/electricity-bill")
def ingest_bill(body: BillIn, authorization: Optional[str] = Header(default=None)) -> dict:
    user = _token_user(authorization)
    fields = {"period_start": _day(body.billing_period_start), "period_end": _day(body.billing_period_end),
              "kwh": _num(body.consumption_kwh), "amount_inr": _num(body.bill_amount)}
    if fields["kwh"] is None and not fields["period_end"]:
        raise HTTPException(status_code=422, detail="No kWh and no billing period end date: nothing to import.")
    issues = validate_fields(fields)
    with session() as s:
        mine = s.exec(select(ImportedBill).where(ImportedBill.profile_id == user.profile_id,
                                                 ImportedBill.status != "rejected")).all()
        dup = next((b for b in mine if (body.source_ref and b.source_ref == body.source_ref)
                    or (b.period_end == fields["period_end"] and b.kwh == fields["kwh"] and fields["period_end"])), None)
        if dup:
            return {"status": "duplicate", "id": dup.id, "message": "This bill was already imported; nothing changed."}
        b = ImportedBill(profile_id=user.profile_id, source=body.source, source_ref=body.source_ref,
                         provider=str(body.provider or "")[:120], period_start=fields["period_start"],
                         period_end=fields["period_end"], kwh=fields["kwh"], amount_inr=fields["amount_inr"],
                         issues_json=json.dumps(issues), received_at=time.time())
        s.add(b)
        s.commit()
        s.refresh(b)
    return {"status": "pending_review", "id": b.id, "issues": issues,
            "message": "Saved for review. It is added to the footprint only after the user confirms it in CampusLedger."}


# ---------- review queue (signed-in user) ----------

def _out(b: ImportedBill) -> dict:
    return {"id": b.id, "source": b.source, "source_label": SOURCE_LABEL.get(b.source, b.source), "provider": b.provider,
            "period_start": b.period_start, "period_end": b.period_end, "kwh": b.kwh, "amount_inr": b.amount_inr,
            "issues": json.loads(b.issues_json), "status": b.status, "received_at": b.received_at}


@router.get("/me/imports")
def list_imports(status: str = "pending", who: Principal = Depends(current_user)) -> dict:
    with session() as s:
        rows = s.exec(select(ImportedBill).where(ImportedBill.profile_id == who.profile_id, ImportedBill.status == status)
                      .order_by(ImportedBill.received_at.desc())).all()
    return {"imports": [_out(b) for b in rows]}


class ConfirmIn(BaseModel):
    period_start: date
    period_end: date
    kwh: float = Field(gt=0)
    amount_inr: Optional[float] = Field(default=None, ge=0)
    replace: bool = False


def _mine(s, who: Principal, import_id: int) -> ImportedBill:
    b = s.get(ImportedBill, import_id)
    if b is None or b.profile_id != who.profile_id:
        raise HTTPException(status_code=404, detail="import not found")
    if b.status != "pending":
        raise HTTPException(status_code=409, detail=f"already {b.status}")
    return b


@router.post("/me/imports/{import_id}/confirm")
def confirm_import(import_id: int, c: ConfirmIn, who: Principal = Depends(current_user)) -> dict:
    issues = validate_fields(c.model_dump(mode="json"))
    if any(i.startswith(("Units", "Billing period dates")) for i in issues):
        raise HTTPException(status_code=422, detail=issues)
    period = c.period_end.strftime("%Y-%m")
    with session() as s:
        b = _mine(s, who, import_id)
        rec = s.exec(select(MonthlyRecord).where(MonthlyRecord.profile_id == who.profile_id, MonthlyRecord.period == period)).first()
        inputs = PersonalInputs.model_validate_json(rec.inputs_json) if rec else PersonalInputs(period=period)
        if inputs.electricity and not c.replace:
            raise HTTPException(status_code=409, detail=f"{period} already has {inputs.electricity.kwh:g} kWh "
                                                        f"({inputs.electricity.provenance}). Replace it?")
        inputs.electricity = ElectricityInput(kwh=c.kwh, provenance="measured", bill_amount_inr=c.amount_inr,
                                              source=SOURCE_LABEL.get(b.source, b.source))
        if rec is None:
            rec = MonthlyRecord(profile_id=who.profile_id, period=period, inputs_json="", is_sample=False)
        rec.inputs_json = inputs.model_dump_json()
        b.status, b.decided_at = "confirmed", time.time()
        b.period_start, b.period_end, b.kwh, b.amount_inr = c.period_start.isoformat(), c.period_end.isoformat(), c.kwh, c.amount_inr
        s.add(rec)
        s.add(b)
        s.commit()
    return {"saved_period": period, "kwh": c.kwh, "provenance": "measured", "warnings": issues}


@router.post("/me/imports/{import_id}/reject")
def reject_import(import_id: int, who: Principal = Depends(current_user)) -> dict:
    with session() as s:
        b = _mine(s, who, import_id)
        b.status, b.decided_at = "rejected", time.time()
        s.add(b)
        s.commit()
    return {"rejected": import_id}
