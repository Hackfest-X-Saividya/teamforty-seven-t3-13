# Team test checklist

## Stage 0
1. Fresh clone, run the setup commands in CLAUDE.md. Expect no errors.
2. `cd backend && .venv/bin/python -m pytest -q`. Expect all tests passing.
3. Build the frontend and start uvicorn; open http://127.0.0.1:8000. Expect "CampusLedger" and "61 emission factors loaded".
4. Open http://127.0.0.1:8000/api/factors. Expect JSON with `count: 61`.
5. In factors.json, blank any `source_url` of an official factor and re-run pytest. Expect failures. Undo the edit.
