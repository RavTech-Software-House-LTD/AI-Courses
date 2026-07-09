"""Seed billing.db for the Session-3 MCP demos.

billing.db is gitignored (*.db), so this script is the committed source of
truth — rerun it any time: it drops and recreates everything (idempotent).

    uv run python scripts/seed_billing_db.py

Schema mirrors src/db.py's in-memory shapes (users / subscriptions / payments
→ invoices). Money is INTEGER CENTS, per CLAUDE.md — except two PLANTED dirty
rows the `billing-audit` skill exists to find. Don't "fix" them before demoing:
  - invoice 7: amount_cents stored as a float (SQLite happily keeps a REAL
    in a non-strict INTEGER column — exactly how float money sneaks into prod)
  - invoice 8: issued to "mallory", who has no users row (orphan invoice)
"""
from __future__ import annotations

import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "billing.db"

USERS = [
    ("alice", "Alice"),
    ("admin_root", "Root"),
    ("bob", "Bob"),
]

# alice mirrors src/db.py's _SUBS entry exactly: pro / 3 seats / 1500¢
SUBSCRIPTIONS = [
    ("alice", "pro", 3, 1500),
    ("bob", "free", 1, 0),
    ("admin_root", "enterprise", 10, 2500),
]

INVOICES = [
    # (id, subject, amount_cents, status, issued_at)
    (1, "alice", 4500, "paid", "2026-03-01"),
    (2, "alice", 4500, "paid", "2026-04-01"),
    (3, "alice", 4500, "paid", "2026-05-01"),
    (4, "alice", 4500, "open", "2026-06-01"),
    (5, "admin_root", 25000, "paid", "2026-05-15"),
    (6, "admin_root", 25000, "open", "2026-06-15"),
    (7, "alice", 4499.5, "open", "2026-07-01"),   # PLANTED: float money
    (8, "mallory", 9900, "open", "2026-07-02"),   # PLANTED: orphan subject
]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.executescript(
        """
        DROP TABLE IF EXISTS invoices;
        DROP TABLE IF EXISTS subscriptions;
        DROP TABLE IF EXISTS users;
        CREATE TABLE users (subject TEXT PRIMARY KEY, name TEXT NOT NULL);
        CREATE TABLE subscriptions (
            subject TEXT PRIMARY KEY REFERENCES users(subject),
            plan TEXT NOT NULL,
            seats INTEGER NOT NULL,
            unit_price_cents INTEGER NOT NULL
        );
        CREATE TABLE invoices (
            id INTEGER PRIMARY KEY,
            subject TEXT NOT NULL,
            amount_cents INTEGER NOT NULL,
            status TEXT NOT NULL CHECK (status IN ('paid', 'open', 'void')),
            issued_at TEXT NOT NULL
        );
        """
    )
    cur.executemany("INSERT INTO users VALUES (?, ?)", USERS)
    cur.executemany("INSERT INTO subscriptions VALUES (?, ?, ?, ?)", SUBSCRIPTIONS)
    cur.executemany("INSERT INTO invoices VALUES (?, ?, ?, ?, ?)", INVOICES)
    conn.commit()
    conn.close()
    print(
        f"seeded {DB_PATH.name}: {len(USERS)} users, "
        f"{len(SUBSCRIPTIONS)} subscriptions, {len(INVOICES)} invoices "
        "(2 planted dirty rows — see module docstring)"
    )


if __name__ == "__main__":
    main()
