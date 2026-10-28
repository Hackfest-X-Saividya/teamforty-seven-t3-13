from fastapi import APIRouter, HTTPException
from sqlmodel import select

from app.data.loader import load_factors
from app.db import MonthlyRecord, Profile, session
from app.engine.personal import Footprint, PersonalInputs, personal_footprint

router = APIRouter(prefix="/api/personal")


@router.post("/calculate", response_model=Footprint)
def calculate(inputs: PersonalInputs) -> Footprint:
    try:
        return personal_footprint(inputs, load_factors())
    except (KeyError, ValueError, StopIteration) as e:
        raise HTTPException(status_code=422, detail=f"cannot calculate: {e}")


@router.get("/sample")
def sample() -> dict:
    with session() as s:
        p = s.exec(select(Profile).where(Profile.is_sample == True)).first()  # noqa: E712
        if p is None:
            raise HTTPException(status_code=404, detail="sample profile not seeded")
        recs = s.exec(select(MonthlyRecord).where(MonthlyRecord.profile_id == p.id).order_by(MonthlyRecord.period)).all()
        return {
            "profile": {"id": p.id, "name": p.name, "is_sample": p.is_sample},
            "records": [{"period": r.period, "is_sample": r.is_sample,
                         "inputs": PersonalInputs.model_validate_json(r.inputs_json).model_dump()} for r in recs],
        }
