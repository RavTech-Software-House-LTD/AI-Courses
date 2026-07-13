"""billing-data — a custom MCP server over billing.db (Session 3).

Why an MCP server and not a skill? Decision framework: this wraps an external
DATA SOURCE behind typed tools. A skill can only tell Claude *how* to work;
an MCP server gives it something to *call*. (Rule → command → skill → plugin
→ MCP, lightest first — MCP is the heaviest: its tools sit in the tool list
all session.)

Contrast with the generic `billing-db` server in .mcp.json (mcp-server-sqlite,
which exposes arbitrary read_query/write_query): this server is least-privilege
by construction —
  - four narrow, purpose-named tools instead of raw SQL
  - the SQLite connection is opened read-only (mode=ro), so it CANNOT write
  - every query is parameterized; user input never lands in an f-string

Beyond tools, the server exposes the other two MCP capability types (deck
slide 5 — who pulls the trigger):
  - one RESOURCE  (app-controlled)  → @billing-data:schema://tables
  - one PROMPT    (user-controlled) → /mcp__billing-data__tenant_billing_report alice

Run it the way Claude Code does (stdio transport, JSON-RPC on stdin/stdout):
    uv run python mcp_servers/billing_data.py
Or watch the raw protocol frames:  ./scripts/mcp_smoke.sh

SDK note: mcp 1.x exposes `FastMCP`; on the SDK's main branch it is being
renamed `MCPServer`. Same decorator API either way.
"""
from __future__ import annotations

import os
import sqlite3
from decimal import Decimal
from pathlib import Path

from mcp.server.fastmcp import FastMCP

mcp = FastMCP("billing-data")

# Fed by .mcp.json's env block: "BILLING_DB_PATH": "${BILLING_DB_PATH:-./billing.db}"
DB_PATH = Path(os.environ.get("BILLING_DB_PATH", "billing.db")).resolve()


def _conn() -> sqlite3.Connection:
    # mode=ro: read-only at the connection level — the security slide's
    # "enforce read-only below the agent, not by asking nicely" point.
    conn = sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True)
    conn.row_factory = sqlite3.Row
    return conn


def _display(cents: int | float) -> str:
    # Money rule (src/billing/CLAUDE.md): integer cents internally, a Decimal
    # STRING only at the edge — never a float in a response.
    return str((Decimal(str(cents)) / 100).quantize(Decimal("0.01")))


@mcp.tool()
def get_subscription(subject: str) -> dict:
    """Get a tenant's subscription: plan, seats, unit price, and amount due per cycle."""
    with _conn() as conn:
        row = conn.execute(
            "SELECT plan, seats, unit_price_cents FROM subscriptions WHERE subject = ?",
            (subject,),
        ).fetchone()
    if row is None:
        return {"subject": subject, "plan": "free", "seats": 1, "unit_price_cents": 0}
    amount_due_cents = row["seats"] * row["unit_price_cents"]
    return {
        "subject": subject,
        "plan": row["plan"],
        "seats": row["seats"],
        "unit_price_cents": row["unit_price_cents"],
        "amount_due_cents": amount_due_cents,
        "amount_due_display": _display(amount_due_cents),
    }


@mcp.tool()
def list_invoices(subject: str | None = None, limit: int = 10) -> list[dict]:
    """List invoices (newest first), optionally filtered to one tenant subject."""
    query = "SELECT id, subject, amount_cents, status, issued_at FROM invoices"
    params: tuple = ()
    if subject is not None:
        query += " WHERE subject = ?"
        params = (subject,)
    query += " ORDER BY issued_at DESC LIMIT ?"
    with _conn() as conn:
        rows = conn.execute(query, params + (min(limit, 100),)).fetchall()
    return [
        # amount_cents passes through raw — for the planted dirty row (invoice 7)
        # that is a float on purpose, so the audit can see the taint. amount_display
        # is always the safe Decimal string from _display().
        {**dict(row), "amount_display": _display(row["amount_cents"])}
        for row in rows
    ]


@mcp.tool()
def revenue_summary() -> dict:
    """Summarize paid and outstanding revenue, total and per plan."""
    with _conn() as conn:
        totals = conn.execute(
            """
            SELECT status, CAST(SUM(amount_cents) AS INTEGER) AS cents
            FROM invoices WHERE status IN ('paid', 'open') GROUP BY status
            """
        ).fetchall()
        per_plan = conn.execute(
            """
            SELECT s.plan, CAST(SUM(i.amount_cents) AS INTEGER) AS cents
            FROM invoices i JOIN subscriptions s ON s.subject = i.subject
            WHERE i.status = 'paid' GROUP BY s.plan
            """
        ).fetchall()
    by_status = {row["status"]: row["cents"] for row in totals}
    return {
        "paid_cents": by_status.get("paid", 0),
        "paid_display": _display(by_status.get("paid", 0)),
        "outstanding_cents": by_status.get("open", 0),
        "outstanding_display": _display(by_status.get("open", 0)),
        "paid_by_plan": {
            row["plan"]: {"cents": row["cents"], "display": _display(row["cents"])}
            for row in per_plan
        },
    }


def _schema_ddl() -> str:
    with _conn() as conn:
        rows = conn.execute(
            "SELECT sql FROM sqlite_master WHERE type = 'table' AND sql IS NOT NULL"
        ).fetchall()
    return "\n\n".join(row["sql"] for row in rows)


@mcp.tool()
def describe_schema() -> str:
    """Show the billing database schema (table DDL)."""
    return _schema_ddl()


# Same DDL as the describe_schema TOOL above, exposed both ways on purpose:
# a tool is pulled by the MODEL mid-reasoning; a resource is attached by the
# app/user — in Claude Code, type @ and pick @billing-data:schema://tables.
@mcp.resource("schema://tables")
def schema_tables() -> str:
    """Billing database schema (table DDL) — read-only reference context."""
    return _schema_ddl()


# User-controlled: surfaces in Claude Code as a slash command —
#   /mcp__billing-data__tenant_billing_report alice
@mcp.prompt()
def tenant_billing_report(subject: str) -> str:
    """Billing report for one tenant: subscription, invoices, anomalies."""
    return (
        f"Using only the billing-data MCP tools, produce a billing report for "
        f"tenant '{subject}':\n"
        f"1. Subscription: plan, seats, and amount due per cycle.\n"
        f"2. Recent invoices, newest first.\n"
        f"3. Flag anomalies: float-typed amounts, unknown subjects, negative cents.\n"
        f"Quote money as the *_display Decimal strings, never floats."
    )


if __name__ == "__main__":
    mcp.run()  # stdio transport — Claude Code spawns this per session
