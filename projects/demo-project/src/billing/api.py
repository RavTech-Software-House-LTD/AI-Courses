"""Billing & subscription endpoints — caller #3 of validateToken().

Slide-24 status: ✗ MISSED (lives in a different subtree the agent's grep didn't
reach in the worked example). This file follows the money rules in
`src/billing/CLAUDE.md` — amounts are Decimal, never float.
"""
from __future__ import annotations

from decimal import Decimal

from fastapi import APIRouter

from src.auth import validateToken
from src.cache import cached
from src.db import get_subscription

router = APIRouter(prefix="/billing", tags=["billing"])


@router.get("/subscription")
async def subscription(token: str) -> dict:
    principal = validateToken(token)
    if principal is None:
        return {"error": "unauthorized"}
    sub = get_subscription(principal.subject)
    return {"plan": sub["plan"], "amount_due": str(_amount_due(sub))}


@cached
def _amount_due(sub: dict) -> Decimal:
    # PLANTED BUG — the /security-review demo target: tax uses float() for money,
    # violating the money rule (Decimal only; see .claude/rules/money.md). The
    # seats*price term below is correctly Decimal; only the tax line is the plant.
    tax = float(sub["unit_price_cents"]) * 0.075
    return Decimal(sub["seats"]) * Decimal(sub["unit_price_cents"]) / Decimal(100) + Decimal(tax)
