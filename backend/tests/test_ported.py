"""Features ported from carbon-app v1.10: PDF bill reader → review queue, route distance, PNG factor."""
import io

import pytest
from fastapi.testclient import TestClient

from app.integrations import route_distance
from app.main import app


def _bill_pdf(lines: list[str]) -> bytes:
    from reportlab.pdfgen import canvas
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    for i, line in enumerate(lines):
        c.drawString(60, 780 - 18 * i, line)
    c.save()
    return buf.getvalue()


BILL = ["BESCOM Electricity Bill", "Billing Period: 01/09/2026 - 30/09/2026", "Tariff: LT2A",
        "Pres. Rdg: 5230", "Prev. Rdg: 5088", "Constant: 1", "Units Consumed: 142", "Current Bill Amt: 1136.00",
        "Consumer name and address are printed here but never read."]


@pytest.mark.real_auth
def test_pdf_bill_goes_to_review_queue_and_is_checked():
    with TestClient(app) as c:
        c.post("/api/auth/register", json={"mode": "personal", "email": "pdf@example.test", "password": "demo-pass-2026"})
        pdf = _bill_pdf(BILL)
        r = c.post("/api/me/bill/pdf", files={"file": ("bill.pdf", pdf, "application/pdf")}).json()
        assert r["status"] == "pending_review" and r["reading"]["status"] == "checked"          # (5230 − 5088) × 1 = 142
        assert r["reading"]["fields"]["kwh"] == 142 and r["reading"]["fields"]["amount_inr"] == 1136.0
        assert "name" not in str(r["reading"]["fields"]).lower()
        q = c.get("/api/me/imports").json()["imports"]
        assert q[0]["source_label"] == "PDF bill" and q[0]["period_end"] == "2026-09-30"
        assert c.post("/api/me/bill/pdf", files={"file": ("again.pdf", pdf, "application/pdf")}).json()["status"] == "duplicate"
        assert c.post("/api/me/bill/pdf", files={"file": ("x.pdf", b"not a pdf", "application/pdf")}).status_code == 415


def test_route_distance_uses_lookup(monkeypatch):
    async def fake(origin, destination):
        return {"provider": "osrm", "distance_km": 7.4, "basis": "driving road distance", "cached": False}
    monkeypatch.setattr(route_distance, "compute", fake)
    with TestClient(app) as c:
        assert c.post("/api/me/route-distance", json={"origin": "Koramangala", "destination": "RV University"}).json()["distance_km"] == 7.4


def test_png_reading_counts_as_cooking_gas():
    with TestClient(app) as c:
        assert c.post("/api/me/inputs/png", json={"period": "2026-10", "scm": 10, "replace": True}).status_code == 200
        lines = next(m for m in c.get("/api/me/inputs").json()["months"] if m["period"] == "2026-10")["lines"]
        png = next(l for l in lines if l["id"] == "png")
        assert png["kg"] == pytest.approx(19.0) and png["quality"] == "unverified"
        cats = {x["key"]: x for x in c.get("/api/me/dashboard?view=monthly&day=2026-10-15").json()["current"]["categories"]}
        assert any(l["factor"]["id"] == "fuel_png" for l in cats["cooking_gas"]["lines"])
        c.post("/api/me/inputs/remove", json={"period": "2026-10", "field": "png"})
        lines = next(m for m in c.get("/api/me/inputs").json()["months"] if m["period"] == "2026-10")["lines"]
        assert not any(l["id"] == "png" for l in lines)
