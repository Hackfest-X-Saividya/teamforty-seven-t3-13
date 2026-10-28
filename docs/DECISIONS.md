# Decisions

Each entry: what, why, and whether it deviates from the brief.

1. **Team OS assumed macOS/Linux** (the dev machine is macOS). Commands use `python -m` and npm scripts, no Makefile. Windows users swap `.venv/bin/python` for `.venv\Scripts\python`.
2. **Python 3.14** is what is installed; all dependencies installed and tests pass on it. The brief asks for 3.11+, so this complies.
3. **TypeScript 5.9 instead of 7.0** (the newest on npm). TS 7 is a rewrite; 5.9 is the safer choice for a 24-hour build.
4. **Tailwind v4** with the `@tailwindcss/vite` plugin; theme colours live as CSS tokens in `frontend/src/index.css`.
5. **frontend/dist is not committed.** It is built by `npm run build` (locally and on the host). FastAPI returns a 503 with a hint if it is missing.
6. **Scope tags for personal mode.** Fuel per litre/kg (petrol, diesel, CNG, LPG) is scope 1; grid electricity is scope 2; per-km commute factors, metro and waste are scope 3. The brief lists "owned vehicles" under scope 1; for a student's commute we use per-km factors and tag them scope 3. Fuel entered in litres is scope 1.
7. **Dated factors.** Factors that change by year share an id prefix and carry `valid_for`. `factor_for` rule (brief 6.3): a date inside a window uses that window; after the latest window uses the latest and says "latest published (FY 2025-26)". A date in a gap year (none at present) uses the most recent earlier factor and says so. A date before the earliest uses the earliest and says so.
8. **Fuel factors rounded as in the brief.** The India GHG paper prints petrol 2.27193 and diesel 2.6444 kg CO2/L; we seed the brief's 2.272 and 2.644 (test vector 10 L diesel = 26.44 kg depends on it) and record the unrounded values in each factor's notes.
9. **CEA v20 link is dead** (404 on 2026-10-28). The FY 2023-24 value 0.727 is confirmed in CEA v22 Annexure I; the note on the factor says so. Source still cited as v20, per the brief.
10. **Extra car rows.** The India GHG paper was opened and the full passenger-car table transcribed (adds LPG small car, Gypsy, sedan <2500, premium sedans/SUVs, maxi van, more diesel rows). All official, same source.
11. **Single SQLite file**, path from `CAMPUSLEDGER_DB` (default `backend/campusledger.db`, git-ignored), re-seeded idempotently at startup.
12. **Trips are monthly.** One-way km × 2 (return) × days per week × 52/12 weeks per month. 52/12 is a calendar convention, shown in every trip formula.
13. **Occupancy** means everyone in the vehicle including the user (driver excluded for cabs is the user's call; the UI says "people sharing"). Cab deadhead km are not counted (noted on every car factor).
14. **Personal edits are not saved in Stage 1.** The dashboard can edit a month and recalculates live through the API, but saving records is Stage 2 (`/api/history`). The banner says "edited, not saved".
15. **Provenance bar colours:** a single brass ramp (brightest = measured), checked with the dataviz palette validator in ordinal mode on the dark surface (all checks pass). Unverified parts of category bars are hatched and labelled, never colour alone.
16. **Seed is idempotent and does not overwrite** an existing sample profile. After changing `sample_personal.json`, delete `backend/campusledger.db` (Stage 6 adds a reset button).
17. **Bill amount** is stored with the electricity input for context only; it is not used in any CO2 arithmetic.
18. **Team approval, 2026-10-28:** shipped CEA FY 2024-25 = 0.710 (official, v22 Annexure I); LPG changed to 2.985 kg CO2/kg (derived from IPCC 2006 defaults; ±15% band). Metro and waste stay unverified with their current sources.
19. **Action baseline = one month × 12.** Actions are ranked on the latest month annualised; each formula says so.
20. **₹ saved only where we have a price** (electricity tariff, LPG price). Transport and waste actions show "₹ not estimated" because fares and disposal costs are not sourced; their ₹/tonne uses ₹0 saving.
21. **₹ per tonne** = (capex ÷ lifetime − ₹ saved/yr) ÷ t saved/yr. No discount rate (kept simple; say so in the UI). Ranking order is CO2 saved per year; ₹/tonne is shown per action and is what Stage 4's planner sorts by.
22. **Cycling** removes two-wheeler trips ≤ 8 km from the footprint (cycling burns no fuel; this is not a factor we invented).
23. **History split** = the first action marker's month. Before/after are plain averages of the months on each side, with a note that season and term also change usage.
24. **Saving a month** writes to the sample profile (still flagged SAMPLE). There is no student login (brief rule 7), so there is one profile.
25. **Campus stored as one JSON document** (`CampusDoc`), validated by the Pydantic `Campus` model (rooms → loads with their schedule). Simpler than four tables for a single sample campus; `POST /api/campus/rooms` adds or replaces one room.
26. **Schedule = hours per day + a named calendar** (days per year). `campus_predict(campus, catalog, factors)` takes rooms, schedules and the term calendar together inside `Campus`, rather than three arguments as sketched in the brief.
27. **Load provenance = wattage provenance.** Catalog watts are "assumed" (±30%), so the share bar shows most campus CO2e as assumed until Stage 4's measured override.
28. **Campus scenario changes** are `set_hours`, `scale_hours`, `set_count`, `swap_appliance`, each optionally limited to a room, load or category. Baseline and scenario are both fully recomputed (`compare_campus`).
29. **Diesel and LPG logs** are summed over the logged months (sample: 12 months, Nov 2025 to Oct 2026) and tagged scope 1. Electricity uses the date-aware grid factor for the campus's `on_date`.
30. **Room colours** reuse the validated 3-step brass ramp (highest / middle / lowest third), always with a legend and the number beside each bar.
31. **Monthly reconciliation** compares each bill with predicted-year ÷ 12. The page says so; the whole-period check is the fairer one.
32. **Planner works on campus mode** with its own action library (`campus_actions.json`), greedy by ₹/tonne, ties broken by the bigger CO2 saving, recomputed after every pick, and skips actions that add nothing on top (overlap).
33. **Measured override** = `POST /api/campus/rooms/{room}/loads/{load}/measure {watts}`; sets `watts_provenance: measured`, so the line's band goes from ±30% to ±5% (official grid factor) and the unverified flag goes.
34. `CampusChange.room_types` added so an action can target, e.g., teaching rooms but not the server room.
35. **Report covers both modes:** campus baseline + rooms, the planner at a 20% target (`/api/report?target_pct=`), the sample student's latest month and top 3 actions, then caveats and every placeholder. The placeholder list is read from the data files at request time so it can't go stale.
36. **Printing** uses `@media print` to switch the colour tokens to a light paper palette, hide navigation and buttons, and print link URLs after source names.
37. **CSV** has one row per emission line (campus loads, site fuel, personal lines) with formula, factor, quality, scope, provenance, band and source URL.
38. **Reset demo data** = `POST /api/demo/reset` (re-seeds the sample profile, months, markers and campus). The footer button asks for confirmation.
39. **Pages load on demand** (`React.lazy`). First load 264 kB (84 kB gzip); the chart library is a separate 349 kB chunk. Vite's size warning is gone.
40. **Accessibility basics:** skip link, labelled nav, visible focus ring, reduced-motion support, an error boundary per page, text labels next to every colour.

## Stage 7 (branch stage-7-ai)
41. **Providers (team choice):** Gemini Flash first for text and vision, Groq as the text fallback, OpenRouter as the last resort (also the vision backup; Groq is skipped for images). Plain HTTPS via httpx, no SDKs. Default models `gemini-3.6-flash`, `openai/gpt-oss-120b`, `openrouter/free` (OpenRouter's free router picks a model at random), all overridable by env.
42. **Off by default.** LLM calls happen only with `AI_ENABLED=1` and a key. Keys come from the environment, are never returned (`/api/ai/status` shows only configured: true/false) and never logged.
43. **RAG without embeddings.** The corpus is 12 short quoted passages from sources we opened (CEA v22, India GHG road paper, IPCC 2006 Ch 1, OECD LCA, UK DESNZ). Keyword scoring with IDF picks 3; no embedding provider, no vector DB, no extra key. Options considered: hosted embeddings (another key and latency for 12 passages) and local embeddings (a large model download); neither is worth it at this size.
44. **Number guard.** The LLM writes prose only. An answer is rejected (template shown instead) if it states any number not present in the passages or the engine result, cites a passage it was not given, or cites nothing.
45. **Bill scan graph** (LangGraph 1.2.18): ingest → extract → validate → ask_user | ready. Compiled with no checkpointer; `extract` clears the image from state; nothing touches disk. A person always confirms; only `/api/ai/bill/confirm` writes, as a MEASURED electricity record for the month the bill ends. Manual entry remains the main path.
46. **Fallbacks and cached demo:** explanations fall back to a cached real answer (`app/ai/demo_cache.json`, empty until someone runs with a key) and then to a plain template; bill scan has a cached demo extraction ("Try the demo bill") and points to manual entry on failure.
47. **Anomaly flag** is statistics: same month last year (±25%) when available, else robust z (median absolute deviation, cut-off 3.5). Both thresholds are defaults.
48. **IoT planner** uses the engine's `emission()` so bench and room bars share the grid factor and formulas. Part wattages are placeholders.
## Stage 8 (branch stage-8-org, cut from main at v1-demo; independent of stage-7-ai)
49. **Organization → Facilities** sits above Campus without changing it. A facility with `campus_id` reuses `campus_predict`; for a period shorter or longer than 12 months its lines are pro-rated by months ÷ 12 (said in each formula).
50. **One calculation path.** Facility activities are built as `Activity` objects and go through `emission()` and `summarise()`; labels, ranges and the dated CEA factor (per month) come for free.
51. **Scopes by boundary, not by factor default.** On-site fuel and company vehicles are scope 1 (vehicles logged by km keep their per-km factor but are re-tagged scope 1 with an `owned_vehicle_scope1` flag); electricity is scope 2 location-based; commuting, business ground travel and waste are scope 3.
52. **Commuting** = headcount × mode share × average one-way km × 2 × working days per month, `assumed` unless entered. Shares need not add to 1; the rest is treated as walking/cycling (zero) and the note says so.
53. **Reuse:** office actions are ranked by the existing `rank_actions` on a facility's average month (only electricity, fuel and waste are carried into that view); campus-linked facilities reuse `reconcile_months` and `plan_target`. Office action numbers are new placeholders (`org_actions.json`).
54. **Target tracking:** progress = (baseline − current) ÷ baseline ÷ target; "no change" if the change is under 0.1% (display default).
55. **Not added:** flights, trains and hotels (no sourced Indian factor approved), market-based scope 2, refrigerants, purchased goods. The UI, report and methodology carry: "Indicative; not a complete GHG Protocol inventory; not BRSR-ready".
56. **Stored as one JSON document** (`OrgDoc`), seeded idempotently and restored by "Reset demo data".
