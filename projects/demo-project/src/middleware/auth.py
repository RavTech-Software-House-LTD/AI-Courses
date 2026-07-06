"""HTTP auth middleware — caller #1 of validateToken().

Slide-24 status: ✓ FOUND (close to auth.py, an obvious caller).
"""
from __future__ import annotations

from src.auth import Token, validateToken


async def require_auth(token: str) -> Token:
    principal = validateToken(token)
    if principal is None:
        raise PermissionError("invalid or expired token")
    return principal
