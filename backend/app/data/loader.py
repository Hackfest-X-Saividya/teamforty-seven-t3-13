"""Reads factors.json from disk (the only I/O around the factor table)."""
import json
from functools import lru_cache
from pathlib import Path

from app.engine.actions import Action
from app.engine.campus import Appliance, Campus
from app.engine.factors import Factor, parse_factors

FACTORS_PATH = Path(__file__).with_name("factors.json")
ACTIONS_PATH = Path(__file__).with_name("actions.json")
APPLIANCES_PATH = Path(__file__).with_name("appliances.json")
SAMPLE_CAMPUS_PATH = Path(__file__).with_name("sample_campus.json")
CAMPUS_ACTIONS_PATH = Path(__file__).with_name("campus_actions.json")


@lru_cache(maxsize=1)
def load_factors(path: Path = FACTORS_PATH) -> tuple[Factor, ...]:
    with open(path, encoding="utf-8") as fh:
        return tuple(parse_factors(json.load(fh)))


@lru_cache(maxsize=1)
def load_actions() -> tuple[tuple[Action, ...], dict]:
    """Returns (action library, default prices). All numbers in actions.json are unverified placeholders."""
    with open(ACTIONS_PATH, encoding="utf-8") as fh:
        raw = json.load(fh)
    return tuple(Action.model_validate(a) for a in raw["actions"]), raw["prices"]


@lru_cache(maxsize=1)
def load_catalog() -> dict[str, Appliance]:
    """Appliance catalog. Every wattage is an unverified placeholder."""
    with open(APPLIANCES_PATH, encoding="utf-8") as fh:
        return {a["id"]: Appliance.model_validate(a) for a in json.load(fh)["appliances"]}


def sample_campus() -> Campus:
    """Builds the SAMPLE campus, filling each load's watts and duty cycle from the catalog."""
    with open(SAMPLE_CAMPUS_PATH, encoding="utf-8") as fh:
        raw = json.load(fh)
    cat = load_catalog()
    for room in raw["rooms"]:
        for ld in room["loads"]:
            app = cat[ld["appliance_id"]]
            ld.setdefault("watts", app.watts)
            ld.setdefault("duty_cycle", app.duty_cycle)
            ld.setdefault("watts_provenance", "assumed")
    return Campus.model_validate(raw)


@lru_cache(maxsize=1)
def load_campus_actions() -> tuple[tuple, float]:
    """Returns (campus action library, default tariff ₹/kWh). All numbers are unverified placeholders."""
    from app.engine.planner import CampusAction
    with open(CAMPUS_ACTIONS_PATH, encoding="utf-8") as fh:
        raw = json.load(fh)
    return tuple(CampusAction.model_validate(a) for a in raw["actions"]), raw["tariff_inr_per_kwh"]["value"]
