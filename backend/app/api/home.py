"""Daily check-ins (cooking, home electricity, waste), the monthly goal split into weeks and days, the bill
cross-check that keeps EcoPoints honest, and quiet AI personalisation of daily targets.

Cross-check (electricity): when a month's bill arrives, the kWh the user's ticked electricity targets claimed to save
are compared with what the bill shows against the month before. If less than half of the claimed saving is visible,
the points those targets earned are cut in proportion and the user is told why. Season and guests also move bills,
so the rule is lenient and the message says so. AI only phrases messages and orders suggestions; it never sets a number.
"""
import calendar
import hashlib
import json
import time
from datetime import date, timedelta
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlmodel import select

from app.auth import Principal, current_user
from app.data.loader import load_factors
from app.db import CheckIn, DailyTarget, HomeProfile, MonthlyRecord, PointAdjustment, session
from app.engine.checkins import Home, Rates, day_categories, lpg_rate_from_refills, month_prediction
from app.engine.lookup import factor_for
from app.engine.personal import PersonalInputs, personal_footprint

router = APIRouter(prefix="/api/me")
DEFAULTS = Path(__file__).resolve().parents[1] / "data" / "home_defaults.json"
CLAIM_VISIBLE = 0.5          # at least half the claimed kWh saving must show on the bill
MIN_CLAIM_SHARE = 0.03       # ignore claims under 3% of the baseline (noise)
MIN_CALIB_DAYS = 7           # a week of check-ins in a billed month before calibrating


def defaults() -> dict:
    return json.loads(DEFAULTS.read_text(encoding="utf-8"))


def load_home(s, pid: int) -> Optional[Home]:
    h = s.exec(select(HomeProfile).where(HomeProfile.profile_id == pid)).first()
    return Home.model_validate_json(h.home_json) if h else None


def _checks(s, pid: int) -> dict[date, dict[tuple[str, str], float]]:
    out: dict[date, dict] = {}
    for c in s.exec(select(CheckIn).where(CheckIn.profile_id == pid)).all():
        out.setdefault(date.fromisoformat(c.day), {})[(c.kind, c.item_id)] = c.value
    return out


def _records(s, pid: int) -> dict[str, PersonalInputs]:
    rows = s.exec(select(MonthlyRecord).where(MonthlyRecord.profile_id == pid)).all()
    return {r.period: PersonalInputs.model_validate_json(r.inputs_json) for r in rows}


def rates_for(s, pid: int, home: Home) -> Rates:
    d = defaults()
    r = Rates(lpg_kg_per_hour=d["burner"]["lpg_kg_per_hour"], png_scm_per_hour=d["burner"]["png_scm_per_hour"],
              waste_kg_per_person_day=d["waste_kg_per_person_day"]["value"])
    checks, recs = _checks(s, pid), _records(s, pid)
    refills = [(date.fromisoformat(f.id[11:]), f.quantity) for rec in recs.values() for f in rec.fuels if f.id.startswith("lpg-refill-")]
    minutes = {day: sum(v for (k, _), v in c.items() if k == "cooking") for day, c in checks.items()}
    own = lpg_rate_from_refills(refills, minutes)
    if own:
        r.lpg_kg_per_hour, r.lpg_source = round(own[0], 4), own[1]
    # Calibrate against the most recent billed month that has check-ins in it.
    for period in sorted(recs, reverse=True):
        y, m = (int(x) for x in period.split("-"))
        if sum(1 for day in checks if day.year == y and day.month == m) < MIN_CALIB_DAYS:
            continue
        pred = month_prediction(home, period, checks, r, load_factors())
        rec = recs[period]
        actual = {"electricity": rec.electricity.kwh if rec.electricity and rec.electricity.provenance == "measured" else None,
                  "waste": rec.waste.kg if rec.waste and rec.waste.provenance == "measured" else None}
        for cat, a in actual.items():
            if a and pred[cat] > 0:
                r.calib[cat] = max(0.3, min(3.0, a / pred[cat]))
                r.calib_note[cat] = f"{calendar.month_abbr[m]} {y} bill ÷ check-ins"
        break
    return r


def checkin_fn(s, pid: int):
    """For the dashboard: day → {category: lines}; None if the user has no routine yet."""
    home = load_home(s, pid)
    if home is None:
        return None
    rates, checks, f = rates_for(s, pid, home), _checks(s, pid), load_factors()
    return lambda day: {k: c.lines for k, c in day_categories(home, day, checks.get(day, {}), rates, f).items()}


# ---------- routine ----------

@router.get("/home")
def get_home(who: Principal = Depends(current_user)) -> dict:
    d = defaults()
    with session() as s:
        h = load_home(s, who.profile_id)
    return {"has_home": h is not None, "home": (h or Home.model_validate(d["default_home"])).model_dump(),
            "chips": {"meal_minutes": d["meal_minutes"], "appliance_hours": d["appliance_hours"], "waste_levels": d["waste_levels"]},
            "notes": {"burner": d["burner"]["note"], "waste": d["waste_kg_per_person_day"]["note"], "all": d["_note"]}}


@router.put("/home")
def put_home(h: Home, who: Principal = Depends(current_user)) -> dict:
    if len({a.id for a in h.appliances}) != len(h.appliances) or len({m.id for m in h.cooking.meals}) != len(h.cooking.meals):
        raise HTTPException(status_code=422, detail="Each meal and appliance needs a different name.")
    with session() as s:
        row = s.exec(select(HomeProfile).where(HomeProfile.profile_id == who.profile_id)).first() or HomeProfile(profile_id=who.profile_id, home_json="")
        row.home_json = h.model_dump_json()
        s.add(row)
        s.commit()
    return {"saved": True}


# ---------- one-tap daily check-ins ----------

def _day_view(s, who: Principal, day: date) -> dict:
    home = load_home(s, who.profile_id)
    if home is None:
        return {"has_home": False, "day": day}
    rates = rates_for(s, who.profile_id, home)
    cats = day_categories(home, day, _checks(s, who.profile_id).get(day, {}), rates, load_factors())
    return {"has_home": True, "day": day,
            "categories": {k: {"kg": sum(l.kg for l in c.lines), "items": [i.model_dump() for i in c.items],
                               "lines": [l.model_dump() for l in c.lines]} for k, c in cats.items()},
            "rates": {"lpg_kg_per_hour": rates.lpg_kg_per_hour, "lpg_source": rates.lpg_source, "calibration": rates.calib,
                      "calibration_note": rates.calib_note}}


@router.get("/checkins")
def get_checkins(day: Optional[date] = None, who: Principal = Depends(current_user)) -> dict:
    with session() as s:
        return _day_view(s, who, day or date.today())


class CheckInIn(BaseModel):
    day: date
    kind: str = Field(pattern="^(cooking|appliance|waste)$")
    item_id: str = Field(min_length=1, max_length=60)
    value: Optional[float] = Field(default=None, ge=0, le=1440)     # None = back to the routine


@router.post("/checkins")
def post_checkin(c: CheckInIn, who: Principal = Depends(current_user)) -> dict:
    if c.day > date.today():
        raise HTTPException(status_code=422, detail="Check-ins are for today or earlier.")
    with session() as s:
        for row in s.exec(select(CheckIn).where(CheckIn.profile_id == who.profile_id, CheckIn.day == c.day.isoformat(),
                                                CheckIn.kind == c.kind, CheckIn.item_id == c.item_id)):
            s.delete(row)
        if c.value is not None:
            s.add(CheckIn(profile_id=who.profile_id, day=c.day.isoformat(), kind=c.kind, item_id=c.item_id, value=c.value))
        s.commit()
        return _day_view(s, who, c.day)


@router.post("/checkins/confirm-all")
def confirm_all(day: date, who: Principal = Depends(current_user)) -> dict:
    """'As usual': confirm every routine value for the day in one tap."""
    if day > date.today():
        raise HTTPException(status_code=422, detail="Check-ins are for today or earlier.")
    with session() as s:
        home = load_home(s, who.profile_id)
        if home is None:
            raise HTTPException(status_code=404, detail="Set up your home routine first.")
        have = _checks(s, who.profile_id).get(day, {})
        for m in home.cooking.meals:
            if ("cooking", m.id) not in have:
                s.add(CheckIn(profile_id=who.profile_id, day=day.isoformat(), kind="cooking", item_id=m.id, value=m.usual_min))
        for a in home.appliances:
            if ("appliance", a.id) not in have:
                s.add(CheckIn(profile_id=who.profile_id, day=day.isoformat(), kind="appliance", item_id=a.id, value=a.usual_hours))
        if ("waste", "level") not in have:
            s.add(CheckIn(profile_id=who.profile_id, day=day.isoformat(), kind="waste", item_id="level", value=1.0))
        s.commit()
        return _day_view(s, who, day)


# ---------- monthly goal, split into weeks and days ----------

@router.get("/goal")
def goal(day: Optional[date] = None, who: Principal = Depends(current_user)) -> dict:
    day = day or date.today()
    f = load_factors()
    with session() as s:
        recs = _records(s, who.profile_id)
        home = load_home(s, who.profile_id)
        cur = date(day.year, day.month, 1).strftime("%Y-%m")
        done = [r for r in s.exec(select(DailyTarget).where(DailyTarget.profile_id == who.profile_id, DailyTarget.completed == True)).all()  # noqa: E712
                if r.day.startswith(cur)]
    base_period = max((p for p in recs if p < cur), default=None)
    if base_period is None:
        return {"has_goal": False, "note": "Add one month of bills to set a goal."}
    baseline = personal_footprint(recs[base_period], f).all.total_kg
    pct = home.goal_pct if home else 0.10
    dim = calendar.monthrange(day.year, day.month)[1]
    target_cut = baseline * pct
    claimed = sum(r.est_kg for r in done)
    return {"has_goal": True, "goal_pct": pct, "baseline_period": base_period, "baseline_kg": baseline,
            "month_target_kg": baseline - target_cut, "cut_month_kg": target_cut, "cut_week_kg": target_cut / dim * 7,
            "cut_day_kg": target_cut / dim, "claimed_month_kg": claimed, "days_in_month": dim, "day_of_month": day.day,
            "on_track": claimed >= target_cut * day.day / dim,
            "note": f"Goal: {round(pct * 100)}% below {base_period}. Ticked targets are estimates until the bill arrives; the bill check confirms them."}


# ---------- bill cross-check → point adjustments and alerts ----------

def _grid(day: date) -> float:
    return factor_for(load_factors(), "grid_india", day).factor.value


def run_checks(s, who: Principal) -> list[PointAdjustment]:
    recs = _records(s, who.profile_id)
    rules = json.loads((Path(__file__).resolve().parents[1] / "data" / "habits.json").read_text(encoding="utf-8"))["rules"]
    billed = sorted(p for p, r in recs.items() if r.electricity and r.electricity.provenance == "measured")
    targets = s.exec(select(DailyTarget).where(DailyTarget.profile_id == who.profile_id, DailyTarget.category == "electricity",
                                               DailyTarget.completed == True)).all()  # noqa: E712
    out = []
    for prev, period in zip(billed, billed[1:]):
        y, m = (int(x) for x in period.split("-"))
        mine = [t for t in targets if t.day.startswith(period)]
        g = _grid(date(y, m, 15))
        claimed = sum(t.est_kg for t in mine) / g
        base, actual = recs[prev].electricity.kwh, recs[period].electricity.kwh
        visible = base - actual
        existing = s.exec(select(PointAdjustment).where(PointAdjustment.profile_id == who.profile_id, PointAdjustment.period == period,
                                                        PointAdjustment.category == "electricity")).first()
        if claimed < MIN_CLAIM_SHARE * base or visible >= CLAIM_VISIBLE * claimed:
            if existing:                      # the bill was corrected, or it now adds up: give the points back
                s.delete(existing)
            continue
        shortfall = min(1.0, (claimed - max(visible, 0)) / claimed)
        earned = len(mine) * rules["points_per_completed_target"]
        cut = -round(earned * shortfall)
        detail = {"baseline_period": prev, "baseline_kwh": base, "bill_kwh": actual, "claimed_kwh": round(claimed, 1),
                  "visible_kwh": round(visible, 1), "targets": len(mine), "earned": earned}
        reason = (f"Your {calendar.month_name[m]} bill shows {round(max(visible, 0), 1)} kWh less than {calendar.month_abbr[int(prev[5:])]}, "
                  f"but your ticked electricity targets claimed about {round(claimed, 1)} kWh. {abs(cut)} EcoPoints were taken back. "
                  "Weather and guests also change bills; tick only what you did and it evens out.")
        if existing:
            if existing.points != cut:
                existing.points, existing.reason, existing.detail_json, existing.seen = cut, reason, json.dumps(detail), False
                s.add(existing)
            out.append(existing)
        else:
            a = PointAdjustment(profile_id=who.profile_id, period=period, category="electricity", points=cut, reason=reason,
                                detail_json=json.dumps(detail), created_at=time.time())
            s.add(a)
            out.append(a)
    s.commit()
    return out


@router.get("/alerts")
def alerts(who: Principal = Depends(current_user)) -> dict:
    with session() as s:
        run_checks(s, who)
        rows = s.exec(select(PointAdjustment).where(PointAdjustment.profile_id == who.profile_id).order_by(PointAdjustment.created_at.desc())).all()
        return {"alerts": [{"id": a.id, "period": a.period, "category": a.category, "points": a.points, "reason": a.reason,
                            "detail": json.loads(a.detail_json), "seen": a.seen} for a in rows]}


@router.post("/alerts/{alert_id}/seen")
def alert_seen(alert_id: int, who: Principal = Depends(current_user)) -> dict:
    with session() as s:
        a = s.get(PointAdjustment, alert_id)
        if a is None or a.profile_id != who.profile_id:
            raise HTTPException(status_code=404, detail="not found")
        a.seen = True
        s.add(a)
        s.commit()
    return {"seen": alert_id}


# ---------- quiet AI personalisation of daily targets ----------

_AI_CACHE: dict[str, dict] = {}


@router.get("/targets/ai")
def targets_ai(day: Optional[date] = None, who: Principal = Depends(current_user)) -> dict:
    """Order today's suggestions for this person and add a few words each. Uses Gemini → Groq → OpenRouter when AI is
    on; falls back to the engine's order. Learns from history: what they choose, what they finish, what the bills confirmed."""
    from app.ai.config import ai_enabled
    from app.ai.explain import _numbers
    from app.ai.providers import AllProvidersFailed, generate
    from app.api.me import _targets_view
    day = day or date.today()
    with session() as s:
        view = _targets_view(s, who, day)
        since = (day - timedelta(days=30)).isoformat()
        hist = [r for r in s.exec(select(DailyTarget).where(DailyTarget.profile_id == who.profile_id)).all() if r.day >= since]
        cuts = s.exec(select(PointAdjustment).where(PointAdjustment.profile_id == who.profile_id)).all()
    sugg = view["suggestions"]
    keys = [x["target_key"] for x in sugg]
    if not sugg or not ai_enabled():
        return {"order": keys, "notes": {}, "source": "engine"}
    stats = {}
    for r in hist:
        st = stats.setdefault(r.habit_id, {"chosen": 0, "done": 0})
        st["chosen"] += 1
        st["done"] += int(r.completed)
    facts = json.dumps({"suggestions": [{"key": x["target_key"], "label": x["label"], "category": x["category"]} for x in sugg],
                        "last_30_days": stats, "bill_checks_failed_for": sorted({c.category for c in cuts})}, sort_keys=True)
    ck = hashlib.sha256(f"{who.profile_id}:{day}:{facts}".encode()).hexdigest()
    if ck in _AI_CACHE:
        return _AI_CACHE[ck]
    prompt = ("Order these daily climate actions for this person, most useful first, favouring ones they actually finish and "
              "avoiding categories where their bill checks failed unless the action is concrete. For each key give a reason of at "
              "most 8 words, friendly, no numbers. Reply as JSON {\"order\": [keys], \"notes\": {key: reason}}. Data: " + facts)
    try:
        text, provider = generate(prompt, json_mode=True)
        data = json.loads(text.strip().removeprefix("```json").removesuffix("```"))
        order = [k for k in data.get("order", []) if k in keys]
        order += [k for k in keys if k not in order]
        notes = {k: str(v)[:70] for k, v in (data.get("notes") or {}).items() if k in keys and not _numbers(str(v))}
        out = {"order": order, "notes": notes, "source": provider}
    except (AllProvidersFailed, ValueError, AttributeError, TypeError):
        out = {"order": keys, "notes": {}, "source": "engine"}
    _AI_CACHE[ck] = out
    return out
