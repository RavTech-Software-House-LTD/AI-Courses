"""User endpoints — caller #2 of validateToken().

Slide-24 status: ✓ FOUND (an obvious api/ caller).
"""
from __future__ import annotations

from fastapi import APIRouter

from src.auth import validateToken
from src.db import get_user

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me")
async def me(token: str) -> dict:
    principal = validateToken(token)
    if principal is None:
        return {"error": "unauthorized"}
    return {"user": get_user(principal.subject)}
