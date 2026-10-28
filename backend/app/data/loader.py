"""Reads factors.json from disk (the only I/O around the factor table)."""
import json
from functools import lru_cache
from pathlib import Path

from app.engine.factors import Factor, parse_factors

FACTORS_PATH = Path(__file__).with_name("factors.json")


@lru_cache(maxsize=1)
def load_factors(path: Path = FACTORS_PATH) -> tuple[Factor, ...]:
    with open(path, encoding="utf-8") as fh:
        return tuple(parse_factors(json.load(fh)))
