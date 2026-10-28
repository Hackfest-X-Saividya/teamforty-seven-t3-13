"""SQLite storage. Stores inputs only; every result is recomputed by the engine on request."""
import os
from pathlib import Path
from typing import Optional

from sqlmodel import Field, Session, SQLModel, create_engine

DEFAULT_DB = Path(__file__).resolve().parents[1] / "campusledger.db"


class Profile(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    is_sample: bool = False


class MonthlyRecord(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    profile_id: int = Field(foreign_key="profile.id", index=True)
    period: str                    # YYYY-MM
    inputs_json: str               # PersonalInputs as JSON
    is_sample: bool = False


class ActionMarker(SQLModel, table=True):
    """When the user started an action; drawn as a marker on the history chart."""
    id: Optional[int] = Field(default=None, primary_key=True)
    profile_id: int = Field(foreign_key="profile.id", index=True)
    action_id: str
    period: str                    # YYYY-MM the action started
    is_sample: bool = False


class CampusDoc(SQLModel, table=True):
    """The campus inventory (rooms, loads, schedules, fuel logs) stored as one validated JSON document."""
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    campus_json: str
    is_sample: bool = False


class OrgDoc(SQLModel, table=True):
    """The organisation (facilities, monthly activity, target) stored as one validated JSON document."""
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    org_json: str
    is_sample: bool = False


_engine = None


def get_engine():
    global _engine
    if _engine is None:
        url = "sqlite:///" + os.environ.get("CAMPUSLEDGER_DB", str(DEFAULT_DB))
        _engine = create_engine(url, connect_args={"check_same_thread": False})
    return _engine


def init_db() -> None:
    SQLModel.metadata.create_all(get_engine())


def session() -> Session:
    return Session(get_engine())
