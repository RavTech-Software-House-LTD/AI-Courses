"""Stripe webhook receiver — auth contract only.

No assertion touches the payment amount's type: src/webhooks/stripe.py carries
the planted float-money violation (money-reviewer's target), and fixing it must
not turn this suite red.
"""
from fastapi.testclient import TestClient

from src.auth import issue_token
from src.main import app

client = TestClient(app)


def test_webhook_accepts_authenticated_event() -> None:
    token = issue_token("stripe_service")
    resp = client.post(
        "/webhooks/stripe",
        params={"token": token},
        json={"data": {"amount": 1999}},
    )
    assert resp.json() == {"received": True}


def test_webhook_rejects_bad_token() -> None:
    resp = client.post(
        "/webhooks/stripe",
        params={"token": "tok_garbage"},
        json={"data": {"amount": 1999}},
    )
    assert resp.json() == {"error": "unauthorized"}
