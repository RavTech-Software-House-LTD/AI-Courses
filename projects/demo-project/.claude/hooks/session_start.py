#!/usr/bin/env python3
"""SessionStart context injector — whatever this prints becomes context (slide 11).

Kept short on purpose: this text is paid for at the start of every session.
SessionStart cannot block (exit 2 only surfaces a notice); it loads context.
Test standalone:  .claude/hooks/session_start.py < .claude/hooks/samples/session_start.json
"""
print(
    "[demo-billing-api harness] Gates: `uv run pytest -q`, `uv run ruff check .`, "
    "`uv run mypy` must be green before work is done — the Stop hook enforces the "
    "test gate. Money is Decimal, never float. Every tool call is audit-logged to "
    "logs/agent-audit.jsonl. Responsibilities: CONTRACT.md."
)
