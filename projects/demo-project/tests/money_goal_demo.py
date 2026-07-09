"""PLANTED RED test — the Session-5 `/goal` demo target (slides 5-8).

This file deliberately does NOT match pytest's ``test_*.py`` pattern, so a
bare ``uv run pytest`` never collects it (the Session-4 quality gates stay
green). It only runs when targeted explicitly:

    uv run pytest tests/money_goal_demo.py -q

At the planted baseline it FAILS: ``src/webhooks/stripe.py`` stores the
payment amount as ``float`` (the CLAUDE.md violation the money-reviewer
flags). The `/goal` demo sets

    /goal the money demo test passes: `uv run pytest tests/money_goal_demo.py` exits 0

then asks Claude to fix the money handling — the goal clears when the fix
lands. Any correct fix passes: ``Decimal`` or integer cents both satisfy the
assertion. Don't "fix" stripe.py outside the demo; reset with
``git checkout -- src/webhooks/stripe.py`` afterward.
"""
from __future__ import annotations

from fastapi.testclient import TestClient

from src import db
from src.auth import issue_token
from src.main import app

client = TestClient(app)


def test_webhook_stores_money_safely() -> None:
    tok = issue_token("alice")
    resp = client.post(f"/webhooks/stripe?token={tok}", json={"data": {"amount": "1999"}})
    assert resp.status_code == 200
    assert resp.json() == {"received": True}

    subject, amount = db._PAYMENTS[-1]
    assert subject == "alice"
    assert not isinstance(amount, float), (
        f"payment stored as float ({amount!r}) — money must be Decimal or "
        "integer cents (CLAUDE.md: Forbidden #1)"
    )
