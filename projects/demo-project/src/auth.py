"""Authentication — token validation.

This is the core module the Session-1 demos revolve around. `validateToken()`
is deliberately shipped in a "before" state (see DEMOS.md): on an expired token
it returns ``None`` instead of raising. The prompt-engineering demo (slides
18-19) refactors it to raise ``TokenExpired``.

The same function is called from five other modules (middleware, api/users,
billing, admin, webhooks) — that fan-out is the whole point of the slide-24
"missed callers" story.
"""
from __future__ import annotations

import time
from dataclasses import dataclass


@dataclass
class Token:
    subject: str
    expires_at: float  # unix epoch seconds


# ponytail: in-memory token store — a real service verifies a signed JWT.
_ISSUED: dict[str, Token] = {}


def issue_token(subject: str, ttl_seconds: int = 3600) -> str:
    raw = f"tok_{subject}_{int(ttl_seconds)}"
    _ISSUED[raw] = Token(subject=subject, expires_at=time.time() + ttl_seconds)
    return raw


def validateToken(token: str) -> Token | None:  # noqa: N802  (camelCase mirrors the slides)
    """Return the Token if valid, else None.

    DEMO "before" state: an expired token returns ``None`` rather than raising.
    The slide-19 engineered prompt asks Claude to make this raise ``TokenExpired``,
    keep the signature, and add a test.
    """
    found = _ISSUED.get(token)
    if found is None:
        return None
    if found.expires_at < time.time():
        return None  # planted: should raise TokenExpired
    return found
