"""Database layer — a Graphify "god node" (imported across the whole app).

ponytail: in-memory dicts stand in for Postgres; the point is the fan-IN (many
modules import this), which makes `db` a hub in the graph, not the storage tech.
"""
from __future__ import annotations

_USERS = {"alice": {"name": "Alice"}, "admin_root": {"name": "Root"}}
_SUBS = {"alice": {"plan": "pro", "seats": 3, "unit_price_cents": 1500}}
_PAYMENTS: list = []


def get_user(subject: str) -> dict:
    return _USERS.get(subject, {"name": "unknown"})


def get_subscription(subject: str) -> dict:
    return _SUBS.get(subject, {"plan": "free", "seats": 1, "unit_price_cents": 0})


def list_users() -> list[str]:
    return list(_USERS)


def record_payment(subject: str, amount) -> None:
    _PAYMENTS.append((subject, amount))
