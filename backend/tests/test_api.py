from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    assert client.get("/api/health").json() == {"status": "ok"}


def test_factors_endpoint_returns_count():
    body = client.get("/api/factors").json()
    assert body["count"] == len(body["factors"]) > 0
