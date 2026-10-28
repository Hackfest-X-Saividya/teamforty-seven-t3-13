# Stage reports

## Stage 0: Foundation (budget ~1h, actual ~0.15h wall clock, 13:22 to 13:30 IST, incl. source checks)
- Built: git repo, FastAPI backend (`/api/health`, `/api/factors`, serves `frontend/dist`), React+Vite+TS+Tailwind page showing the factor count, factors.json (61 factors), loader, schema validation, CLAUDE.md, docs (PLAN, DECISIONS, UNVERIFIED, DEPLOY, CREDITS, IDEAS, QA).
- Sources re-opened: India GHG road paper (all brief rows match; full car table added), CEA v22 (Table S 0.675 confirmed; Annexure I confirms 0.727 for FY 2023-24 and lists 0.710 for FY 2024-25, not shipped). CEA v20 URL now 404.
- Fresh-clone gate: `pip install -r`, `npm ci`, `npm run typecheck`, `npm run build` OK; `pytest -q` → 18 passed; uvicorn → `/api/health` `{"status":"ok"}`, `/api/factors` count 61, `/` serves the page.
- Negative check: blanking factor #2's source_name/source_url → 3 failed, 15 passed; restored → 18 passed.
- Unverified: LPG, metro (OECD LCA, life-cycle boundary), waste (UK DESNZ). Proposals in UNVERIFIED.md.

## Stage 1: Engine and personal calculator (budget ~5h, actual ~0.15h wall clock, 13:31 to 13:39 IST)
- Built: engine `factor_for` (date-aware, fallback notes), `emission` (formula, scope, labels, flags, ± band), illustrative uncertainty (larger-of rule, RSS total), `personal_footprint` (all vs verified-only views, categories, shares, top 3, provenance share). SQLite + idempotent seed of a SAMPLE profile with 6 months. `GET /api/personal/sample`, `POST /api/personal/calculate`. Mobile-first dashboard: total + range, biggest source, breakdown chart (hatched unverified), every-line list with badges, detail panel (formula, factor, source link, year, ±), sticky measured/entered/assumed bar, unverified toggle, inputs editor (live, not saved).
- Tests: `pytest -q` → 42 passed (all six 6.6 vectors, lookup fallbacks, uncertainty rule, toggle, API). `npm run typecheck` clean.
- Browser checks (in-app browser, 375 px and desktop): metro line panel shows formula + OECD link; toggle 114.6 kg → 94.8 kg; editing kWh 121 → 242 gives 196.3 kg (+121 × 0.675).
- Unverified: LPG 2.98 (proposal 2.985 derived, IPCC), metro 0.024 (OECD LCA, life-cycle), waste 0.497 (UK DESNZ 2025). Not switched.

## Factor update after Session A (team-approved 2026-10-28)
- Shipped `grid_india_fy2024_25` = 0.710 (official, CEA v22 Annexure I). LPG `fuel_lpg` 2.98 unverified → 2.985 derived (IPCC 2006). Metro and waste stay unverified.
- `pytest -q` → 43 passed (FY 2024-25 lookup added; gap-year rule now tested with a synthetic list). Browser: 62 factors; Oct 2026 = 114.6 kg all / 107.4 kg verified-only; LPG ±15%, no flag.

## Stage 2: Progress, trips and actions (budget ~4h, actual ~0.1h wall clock, 14:05 to 14:12 IST)
- Built: `trip_compare`, `apply_scenario`/`compare` (copy + recompute), `rank_actions` (CO2/yr, ₹/yr, effort, payback, ₹/tonne), `evaluate` for combined actions, `before_after`. 11-action library (`actions.json`, all numbers placeholders). ActionMarker table + seeded markers (Aug 2026). APIs: GET/POST /api/history, POST /api/history/markers, POST /api/trips/compare, GET /api/actions, POST /api/actions/rank. Pages: Progress (monthly bars, marker, before/after), Trips (one way/day/month/year), Actions (top 3, prices, combine). Save-to-history on the dashboard.
- Tests: 56 passed, including overlapping pairs (cab→metro + share cab, AC + LED, bike→bus + cycle) where combined < naive sum, and independent actions adding up exactly.
- Browser: Actions top 3 = AC 24 °C 98 kg ₹1,162 Easy, Cycle 92.9 kg Hard, LED 78.4 kg ₹929 Medium; Trips cab 72.8 kg/month at 12 km.
- Unverified: tariff ₹8/kWh, LPG ₹60/kg, all saving % and capex (listed in UNVERIFIED.md).

## Stage 3: Campus mode (budget ~5h, actual ~0.1h wall clock, 14:11 to 14:16 IST)
- Built: `campus_predict` (per load, room, campus; diesel + LPG scope 1; rooms ranked), `apply_campus_changes`/`compare_campus`. Appliance catalog (10 items, all unverified placeholders). SAMPLE campus: 12 rooms, 12-month generator and canteen LPG logs. CampusDoc storage, idempotent seed. APIs: GET /api/campus, GET/POST /api/campus/rooms, POST /api/campus/predict, POST /api/scenarios/compare. Pages: Campus (totals, scope split, share bar, ranked colour-coded rooms with load/schedule drill-down, by load type) and Simulator (AC hours, fan time, LED swap, per-room counts and hours).
- Tests: 64 passed, incl. the 60-fan vector inside campus_predict (7,920 kWh, 5,346 kg), AC hours change (room + campus), room sort, room-only change, LED swap leaves the baseline untouched, room upsert/validation.
- Browser: AC 4 h → 136.81 t to 118.67 t; Server room −10.35 t (hand check: 15,330 kWh × 0.675).
- Not done: floor-plan grid (optional in the brief).

## Stage 4: Reconciliation and target planner (budget ~3h, actual ~0.1h wall clock, 14:22 to 14:27 IST)
- Built: `reconcile` (gap %, configurable threshold default 15%, questions not findings), `reconcile_months`, campus action library (6, placeholders), `evaluate_campus_actions`, `plan_target` (greedy ₹/tonne, recompute, reachable/unreachable message), measured-wattage override endpoint + "Measured it?" UI, sample electricity bills. Page /campus/plan.
- Tests: 74 passed, incl. gap above/below threshold, configurable threshold, reachable (10%) and unreachable (90%) targets, combined < naive sum in the plan, and the override (assumed ±30% → measured ±5%, flag removed, range narrower).
- Browser: 4 flagged months; 40% target "NOT reachable … 22.5%"; seminar fans 75 W → 68 W measured, 5.35 t → 4.85 t.

## Stage 5: Reports and methodology (budget ~2h, actual ~0.05h wall clock, 14:27 to 14:29 IST)
- Built: GET /api/report (bundle), GET /api/report.csv, GET /api/methodology (from factors.json + data files). Pages /report (print CSS, PDF + CSV buttons) and /methodology.
- Tests: 77 passed (methodology lists exactly the shipped factor ids, all with links; report bundle; CSV has campus + personal rows with formulas).
- PDF: headless Chrome `--print-to-pdf` of /report → 4 pages; page 1 rendered with `sips` and checked: white background, no nav/buttons, tables intact.

## Stage 6: Freeze and polish (budget ~3h, actual ~0.05h wall clock, 14:29 to 14:32 IST)
- Built: reset endpoint + footer button, lazy-loaded routes, error boundary, skip link, focus ring, reduced motion, wrapping mobile header, README, ARCHITECTURE, DEMO_SCRIPT (with backup recording outline).
- Checks: 78 tests passed (incl. reset restores months, markers, rooms, wattages). 375-px pass over all 9 routes: scrollWidth = 375, no error states, no console errors. Fresh clone gate with a missing DB seeds everything (cold start).
- Not done: a real phone test, a screen-reader pass, Lighthouse scores (not run).

## Stage 7: AI features (branch stage-7-ai; budget variable, actual ~0.1h wall clock, 15:10 to 15:17 IST)
- Built: `app/ai/` (config, providers chain, corpus + explain with number guard, LangGraph bill scan, anomaly statistics, IoT planner, eval script), `/api/ai/*`, pages Bill scan and IoT lab, "Why this action?" on Actions, unusual months on Plan and Progress.
- Tests: 91 passed. Providers mocked (chain order, Groq skipped for vision, no keys → failure path), guard rejects an invented "250 kg", bill graph ready / ask_user / bad rate / bad mime / extractor failure, image absent from the result, confirm writes a measured record, status never echoes keys.
- NOT verified: no live call to Gemini, Groq or OpenRouter (no keys in this environment); model IDs taken from provider docs/search, not exercised; bill extraction accuracy NOT measured (no real bills); demo_cache.json is empty.
## Stage 8: Organization mode (branch stage-8-org; actual wall clock 15:17 to 15:23 IST)
- Built: engine `org.py` (Organization/Facility/FacilityMonth/Commute/Target, `facility_lines`, `org_footprint`, `compare_periods`, `track_target`, `facility_average_inputs`), `org_actions.json`, SAMPLE org (Pune office, Bengaluru office, Training campus linked to the sample campus; fleet by fuel log and by km; diesel generator; 24 months), OrgDoc + seed + reset, `/api/org`, `/footprint`, `/target`, `/facility/{id}`, `/compare-facilities`; report section, CSV `facility` column + org rows, methodology caveat. Pages: Organization overview, facility detail, compare.
- Tests: 93 passed, incl. org total = sum of facilities; scopes sum to total (org and each facility); linked campus = Campus mode (and 6-month pro-rating); target reduction / no change / increase (+ reached); boundary scope tags; commute formula; dated grid factor per month; period comparison; rank_actions reuse; API, report and CSV.
- Browser: overview 359.28 t, target 27% of 15%; Pune 131.12 t with office actions; compare page renders Pune vs Bengaluru; methodology shows the caveat; no horizontal overflow.
- Not done: flights/trains/hotels (none sourced or approved); market-based scope 2; facility editing UI (data is seeded; the API is read-only for orgs).
## Redesign (branch redesign; 2026-10-29, ~01:10 to 01:45 by file times)
- Built: accounts and institution access (app/auth.py; PBKDF2 passwords, hashed session tokens and access codes, member/admin roles, registration requests), access checks on every campus/org endpoint, per-user personal data; personal API (dashboard windows, routes and journeys, inputs with duplicate checks, daily targets, EcoPoints, garden, what-if); engines routes.py, dashboard.py, rewards.py, transport.py; buildings on rooms; sample routes and transport. Frontend: new design system (cream/forest, dark theme), sign-in, top mode switcher + sidebar, Personal Home / Inputs / What-if / EcoGarden / History & insights / Settings, Campus dashboard, Transport (campus and organisation); existing pages moved into the new shell.
- Tests: 115 passed (106 existing, run signed in via a conftest override, + 9 new: sign-in required, domain alone refused, wrong code refused, member vs admin writes, per-user data, route statuses and multi-mode legs, dashboard pro-rating / prediction labels, points rules, what-if, transport from fuel and scenario).
- Browser (in-app, light and dark, 1280 px and 375 px): sign-in form for Personal and Campus; targets chosen and completed (+20 EcoPoints); what-if preset; campus admin dashboard and transport; org admin pages; every route of each mode checked for crashes and horizontal overflow (none). Login 401s in the console are the signed-out checks.
- NOT done / not verified: screen-reader pass, a real phone, Lighthouse; organisation shuttle routes are not added to facility totals (by design, noted); PNG emissions not calculated (no sourced factor); location tracking only described as a future optional integration; no rate limit beyond the in-memory login brake; HTTPS cookie `secure` flag depends on the host (set behind TLS).
