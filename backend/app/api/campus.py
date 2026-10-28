"""Stage 3 endpoints: campus inventory, prediction and the what-if simulator."""
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sqlmodel import select

from app.data.loader import load_campus_actions, load_catalog, load_factors
from app.db import CampusDoc, session
from app.engine.campus import Campus, CampusChange, Room, campus_predict, compare_campus
from app.engine.planner import plan_target
from app.engine.reconcile import DEFAULT_THRESHOLD, reconcile_months

router = APIRouter(prefix="/api")


def _doc(s) -> CampusDoc:
    d = s.exec(select(CampusDoc).where(CampusDoc.is_sample == True)).first()  # noqa: E712
    if d is None:
        raise HTTPException(status_code=404, detail="campus not seeded")
    return d


def stored_campus() -> tuple[Campus, bool]:
    with session() as s:
        d = _doc(s)
        return Campus.model_validate_json(d.campus_json), d.is_sample


@router.get("/campus")
def get_campus() -> dict:
    c, is_sample = stored_campus()
    return {"campus": c.model_dump(mode="json"), "is_sample": is_sample,
            "catalog": [a.model_dump() for a in load_catalog().values()]}


@router.get("/campus/rooms")
def get_rooms() -> list[dict]:
    return [r.model_dump() for r in stored_campus()[0].rooms]


@router.post("/campus/rooms")
def upsert_room(room: Room) -> dict:
    """Add a room, or replace the room with the same id."""
    cat = load_catalog()
    unknown = [ld.appliance_id for ld in room.loads if ld.appliance_id not in cat]
    if unknown:
        raise HTTPException(status_code=422, detail=f"unknown appliances: {unknown}")
    with session() as s:
        d = _doc(s)
        c = Campus.model_validate_json(d.campus_json)
        bad = [ld.calendar for ld in room.loads if ld.calendar not in c.calendars]
        if bad:
            raise HTTPException(status_code=422, detail=f"unknown calendars: {bad}")
        c.rooms = [r for r in c.rooms if r.id != room.id] + [room]
        d.campus_json = c.model_dump_json()
        s.add(d)
        s.commit()
    return {"saved": room.id}


class PredictBody(BaseModel):
    campus: Optional[Campus] = None    # omit to use the stored campus


@router.post("/campus/predict")
def predict(body: PredictBody) -> dict:
    c = body.campus or stored_campus()[0]
    return campus_predict(c, load_catalog(), load_factors()).model_dump()


class ScenarioBody(BaseModel):
    changes: list[CampusChange]
    campus: Optional[Campus] = None


@router.post("/scenarios/compare")
def scenario(body: ScenarioBody) -> dict:
    c = body.campus or stored_campus()[0]
    try:
        cmp = compare_campus(c, body.changes, load_catalog(), load_factors())
    except (KeyError, ValueError) as e:
        raise HTTPException(status_code=422, detail=f"bad change: {e}")
    out = cmp.model_dump()
    # The simulator only needs room totals from the two full predictions; drop per-load detail to keep it fast.
    for k in ("baseline", "scenario"):
        out[k] = {"summary": out[k]["summary"], "by_scope": out[k]["by_scope"], "kwh": out[k]["kwh"]}
    return out


class MeasureBody(BaseModel):
    watts: float


@router.post("/campus/rooms/{room_id}/loads/{load_id}/measure")
def measure_load(room_id: str, load_id: str, body: MeasureBody) -> dict:
    """Replace a catalog (assumed) wattage with a measured one: the load's label flips to measured."""
    if body.watts <= 0:
        raise HTTPException(status_code=422, detail="watts must be positive")
    with session() as s:
        d = _doc(s)
        c = Campus.model_validate_json(d.campus_json)
        room = next((r for r in c.rooms if r.id == room_id), None)
        load = next((l for l in room.loads if l.id == load_id), None) if room else None
        if load is None:
            raise HTTPException(status_code=404, detail="room or load not found")
        load.watts, load.watts_provenance = body.watts, "measured"
        d.campus_json = c.model_dump_json()
        s.add(d)
        s.commit()
    return {"room_id": room_id, "load_id": load_id, "watts": body.watts, "watts_provenance": "measured"}


class ReconcileBody(BaseModel):
    threshold: float = DEFAULT_THRESHOLD


@router.post("/campus/reconcile")
def reconcile_campus(body: ReconcileBody) -> dict:
    c = stored_campus()[0]
    pred = campus_predict(c, load_catalog(), load_factors())
    out = reconcile_months(pred.kwh, [(b.period, b.quantity) for b in c.electricity_bills], body.threshold).model_dump()
    out["threshold_is_default"] = body.threshold == DEFAULT_THRESHOLD
    return out


class PlanBody(BaseModel):
    target_pct: float
    tariff_inr_per_kwh: Optional[float] = None


@router.post("/campus/plan-target")
def plan(body: PlanBody) -> dict:
    lib, default_tariff = load_campus_actions()
    tariff = body.tariff_inr_per_kwh if body.tariff_inr_per_kwh is not None else default_tariff
    res = plan_target(stored_campus()[0], body.target_pct, list(lib), tariff, load_catalog(), load_factors())
    return {**res.model_dump(), "tariff_inr_per_kwh": tariff, "default_tariff": default_tariff,
            "library": [a.model_dump() for a in lib]}
