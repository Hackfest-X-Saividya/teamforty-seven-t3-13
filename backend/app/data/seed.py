"""Idempotent seeding of SAMPLE data. Runs at every startup (free hosts may wipe the disk)."""
import json
from pathlib import Path

from sqlmodel import select

from app.data.loader import sample_campus, sample_org
from app.db import ActionMarker, CampusDoc, MonthlyRecord, OrgDoc, Profile, session
from app.engine.personal import PersonalInputs

SAMPLE_PERSONAL = Path(__file__).with_name("sample_personal.json")


def sample_inputs() -> tuple[str, list[PersonalInputs]]:
    raw = json.loads(SAMPLE_PERSONAL.read_text(encoding="utf-8"))
    records = []
    for m in raw["months"]:
        trips = [dict(t, provenance="entered") for t in raw["commute"]]
        cab = raw["cab"]
        trips.append(dict(cab, days_per_week=m["cab_days"], provenance="entered"))
        records.append(PersonalInputs.model_validate({
            "period": m["period"],
            "electricity": {"kwh": m["kwh"], "provenance": m["kwh_provenance"], "bill_amount_inr": m["bill_inr"]},
            "trips": trips,
            "fuels": [{"id": "lpg", "factor_id": "fuel_lpg", "quantity": m["lpg_kg"], "provenance": "entered"}],
            "waste": {"kg": m["waste_kg"], "provenance": "assumed"},
        }))
    return raw["profile"]["name"], records


def seed_personal(reset: bool = False) -> int:
    """Create the sample profile once. With reset=True, replace it. Returns the profile id."""
    name, records = sample_inputs()
    with session() as s:
        existing = s.exec(select(Profile).where(Profile.is_sample == True)).first()  # noqa: E712
        if existing and not reset:
            return existing.id
        if existing:
            for model in (MonthlyRecord, ActionMarker):
                for r in s.exec(select(model).where(model.profile_id == existing.id)):
                    s.delete(r)
            s.delete(existing)
            s.commit()
        p = Profile(name=name, is_sample=True)
        s.add(p)
        s.commit()
        s.refresh(p)
        for rec in records:
            s.add(MonthlyRecord(profile_id=p.id, period=rec.period, inputs_json=rec.model_dump_json(), is_sample=True))
        for m in json.loads(SAMPLE_PERSONAL.read_text(encoding="utf-8")).get("markers", []):
            s.add(ActionMarker(profile_id=p.id, action_id=m["action_id"], period=m["period"], is_sample=True))
        s.commit()
        return p.id


def seed_campus(reset: bool = False) -> int:
    with session() as s:
        existing = s.exec(select(CampusDoc).where(CampusDoc.is_sample == True)).first()  # noqa: E712
        if existing and not reset:
            return existing.id
        c = sample_campus()
        doc = existing or CampusDoc(name=c.name, campus_json="", is_sample=True)
        doc.campus_json = c.model_dump_json()
        s.add(doc)
        s.commit()
        s.refresh(doc)
        return doc.id


def seed_org(reset: bool = False) -> int:
    with session() as s:
        existing = s.exec(select(OrgDoc).where(OrgDoc.is_sample == True)).first()  # noqa: E712
        if existing and not reset:
            return existing.id
        o = sample_org()
        doc = existing or OrgDoc(name=o.name, org_json="", is_sample=True)
        doc.org_json = o.model_dump_json()
        s.add(doc)
        s.commit()
        s.refresh(doc)
        return doc.id


def seed_all() -> None:
    seed_personal()
    seed_campus()
    seed_org()
