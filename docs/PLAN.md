# Plan (stages 1–6)

Refines brief sections 7–9. Names here are what the code will use.

## Data model

Engine-side (Pydantic, pure, in `backend/app/engine/`):

| Model | Fields |
|---|---|
| Factor | id, label, category, scope, value, unit, quality, source_name, source_url, source_year, valid_for?, notes |
| Activity | id, kind (electricity / trip / fuel / waste / load), label, quantity, unit, provenance (measured / entered / assumed), factor_id, occupancy (default 1), on_date |
| EmissionLine | activity id, kg, low, high, uncertainty_pct, formula, scope, provenance, factor (id, label, value, unit, quality, source, year, note), flags |
| Footprint | lines, total (all), total_verified_only, unverified_kg, low/high (root-sum-of-squares), by_category, shares, top_contributors, provenance_share |
| Room, Load, Schedule (stage 3) | Load: appliance, count, watts, watts_provenance, hours_per_day, days_per_week; Schedule: term weeks |
| Scenario, Action, Tariff (stages 2–4) | Action: id, label, effort, capex, lifetime_years, transform (a function of the baseline) |

Storage (SQLite via SQLModel, in `backend/app/db.py`), kept small:

| Table | Purpose |
|---|---|
| Profile | id, name, is_sample |
| MonthlyRecord | id, profile_id, period (YYYY-MM), inputs (JSON: electricity, trips, fuels, waste), is_sample |
| Campus, Room, Load (stage 3) | room inventory; is_sample |
| ActualBill (stage 4) | campus_id, period, kWh, provenance |

The database stores inputs only. All results are recomputed by the engine on request, so a factor fix updates every number.

## API

| Method | Path | Stage | Purpose |
|---|---|---|---|
| GET | /api/health | 0 | liveness |
| GET | /api/factors | 0 | all factors + count |
| GET | /api/personal/sample | 1 | seeded SAMPLE profile with 6 monthly records |
| POST | /api/personal/calculate | 1 | inputs for one month → Footprint |
| GET/POST | /api/history | 2 | monthly records, before/after periods, action start markers |
| POST | /api/trips/compare | 2 | trip_compare per day/month/year |
| POST | /api/actions/rank | 2 | rank_actions with tariff |
| GET/POST | /api/campus/rooms | 3 | room inventory |
| POST | /api/campus/predict | 3 | campus_predict |
| POST | /api/scenarios/compare | 3 | apply_scenario + compare |
| POST | /api/campus/reconcile | 4 | reconcile |
| POST | /api/campus/plan-target | 4 | plan_target |
| GET | /api/report.csv | 5 | CSV export |
| GET | /api/methodology | 5 | factors + caveats for the methodology page |
| POST | /api/demo/reset | 6 | re-seed sample data |

## File-by-file plan

- **Stage 1**: `engine/lookup.py` (factor_for), `engine/uncertainty.py` (illustrative bands, RSS), `engine/emission.py` (emission), `engine/personal.py` (inputs → activities, personal_footprint); `db.py`, `data/seed.py` (idempotent SAMPLE profile, runs at startup); `api/personal.py`; tests `test_engine_vectors.py`, `test_lookup.py`, `test_personal.py`. Frontend: `api.ts`, `types.ts`, `components/` (ProvenanceBadge, FormulaPanel, ShareBar, BreakdownChart, Number), `pages/Personal.tsx`.
- **Stage 2**: `engine/trips.py` (trip_compare), `engine/scenario.py` (apply_scenario, compare), `engine/actions.py` (rank_actions), `data/actions.json` (all costs unverified); `api/history.py`, `api/actions.py`; pages History, Trips, Actions.
- **Stage 3**: `engine/campus.py` (campus_predict), `data/appliances.json` (assumed watts), seed campus; `api/campus.py`; pages CampusRooms, RoomDetail, Simulator.
- **Stage 4**: `engine/reconcile.py`, `engine/planner.py` (plan_target); measured-wattage override in campus API; pages Reconcile, Planner.
- **Stage 5**: `api/report.py` (CSV), `api/methodology.py`; pages Report (print CSS), Methodology.
- **Stage 6**: reset endpoint + button, states, README, ARCHITECTURE, DEMO_SCRIPT.

## Questions for the team (none block Stage 1)

1. **Deploy target?** Assumed: Render free web service (one Python service that builds the frontend). See DEPLOY.md.
2. **Grid factor for FY 2024-25:** CEA v22 Annexure I lists 0.710. Ship it as official? (Not shipped until you say yes.)
3. **Stage 7 LLM provider and keys?** Only needed for Session D.
