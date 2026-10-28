from fastapi import APIRouter

from app.data.seed import seed_campus, seed_org, seed_personal

router = APIRouter(prefix="/api/demo")


@router.post("/reset")
def reset() -> dict:
    """Throw away edits, saved months and measured wattages; restore the SAMPLE profile and campus."""
    return {"personal_profile_id": seed_personal(reset=True), "campus_id": seed_campus(reset=True),
            "org_id": seed_org(reset=True)}
