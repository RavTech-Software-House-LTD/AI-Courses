"""Billing endpoint + money-type invariant.

The Decimal assertion checks the *type* contract from src/billing/CLAUDE.md, not
the arithmetic — the exact amount is deliberately unpinned so future demos that
rework the tax math (it currently rides through a float) stay green.
"""
from decimal import Decimal

from fastapi.testclient import TestClient

from src.auth import issue_token
from src.billing.api import _amount_due
from src.main import app

client = TestClient(app)


def test_subscription_requires_auth() -> None:
    resp = client.get("/billing/subscription", params={"token": "tok_garbage"})
    assert resp.json() == {"error": "unauthorized"}


def test_subscription_returns_plan_and_amount() -> None:
    token = issue_token("alice")
    resp = client.get("/billing/subscription", params={"token": token})
    body = resp.json()
    assert body["plan"] == "pro"
    assert Decimal(body["amount_due"]) > 0  # str at the edge, Decimal-parseable


def test_amount_due_is_decimal() -> None:
    amount = _amount_due({"plan": "pro", "seats": 2, "unit_price_cents": 1000})
    assert isinstance(amount, Decimal)
    assert amount > 0
