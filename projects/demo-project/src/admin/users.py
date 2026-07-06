"""Admin console endpoints (elevated) — caller #4 of validateToken().

Slide-24 status: ✗ MISSED (admin/ subtree, outside the agent's window).
"""
from __future__ import annotations

from fastapi import APIRouter

from src.auth import validateToken
from src.db import list_users

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users")
async def all_users(token: str) -> dict:
    principal = validateToken(token)
    if principal is None or not principal.subject.startswith("admin_"):
        return {"error": "forbidden"}
    return {"users": list_users()}
