"""Smoke tests — always green.

These are the stable half of the Session-5 `/goal` demo ("all tests pass"):
they prove the app boots and auth round-trips, and they stay green no matter
what the demos edit. The deliberately RED half lives in
``tests/money_goal_demo.py`` — kept out of default collection on purpose.
"""
from __future__ import annotations

from fastapi.testclient import TestClient

from src.auth import issue_token, validateToken
from src.main import app

client = TestClient(app)


def test_healthz() -> None:
    resp = client.get("/healthz")
    assert resp.status_code == 200
    assert resp.json() == {"ok": True}


def test_token_round_trip() -> None:
    tok = issue_token("alice")
    principal = validateToken(tok)
    assert principal is not None
    assert principal.subject == "alice"
