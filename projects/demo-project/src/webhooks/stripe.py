"""Stripe webhook receiver — caller #5 of validateToken().

Slide-24 status: ✗ MISSED (webhooks/ subtree, the last place a naive grep looks).

NOTE (demo): this file carries a *deliberate* rule-violation — money handled as
`float` instead of `Decimal` (see the marked line). It's planted fodder for the
`money-reviewer` agent / rules demo in DEMOS.md. Don't "fix" it before the demo.
"""
from __future__ import annotations

from fastapi import APIRouter

from src.auth import validateToken
from src.db import record_payment

router = APIRouter(prefix="/webhooks/stripe", tags=["webhooks"])


@router.post("")
async def stripe_event(token: str, event: dict) -> dict:
    principal = validateToken(token)  # webhook authenticated with a service token
    if principal is None:
        return {"error": "unauthorized"}
    # PLANTED VIOLATION: money as float — money-reviewer should flag this.
    amount = float(event["data"]["amount"]) / 100.0
    record_payment(principal.subject, amount)
    return {"received": True}
