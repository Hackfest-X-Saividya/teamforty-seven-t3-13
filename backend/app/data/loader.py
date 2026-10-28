"""Reads factors.json from disk (the only I/O around the factor table)."""
import json
from functools import lru_cache
from pathlib import Path

from app.engine.actions import Action
from app.engine.factors import Factor, parse_factors

FACTORS_PATH = Path(__file__).with_name("factors.json")
ACTIONS_PATH = Path(__file__).with_name("actions.json")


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
