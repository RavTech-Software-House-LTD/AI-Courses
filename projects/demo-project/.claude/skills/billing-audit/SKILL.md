---
name: billing-audit
description: Audit the seeded billing database (billing.db) for money-rule violations —
  float-tainted amounts, negative cents, invoices issued to unknown subjects. Use when
  asked to audit, sanity-check, or validate billing DATA. Not for reviewing code
  (that is the money-reviewer agent's job).
argument-hint: "[subject — omit to audit all tenants]"
allowed-tools: Read, Bash(sqlite3 *)
---

# Billing data audit

<!-- Why a SKILL and not a rule: this is a procedure invoked occasionally, not a
     constraint worth paying for every turn. Why not an MCP server: it needs no
     new tool surface — sqlite3 + instructions are enough. (Decision framework:
     rule → command → skill → plugin → MCP, lightest that works wins.) -->

Audit `billing.db` for violations of the repo's money rules (`CLAUDE.md`,
`src/billing/CLAUDE.md`). The database is seeded by
`uv run python scripts/seed_billing_db.py` — if it is missing or empty, run that
first.

Steps:

1. Read `references/audit-checklist.md` (in this skill's directory) and run each
   SQL check there against `billing.db` with the `sqlite3` CLI, read-only:
   `sqlite3 "file:billing.db?mode=ro" "<query>"`.
2. If the user named a subject, add `AND subject = '<subject>'` to each check;
   otherwise audit all tenants.
3. Report findings in the format of `examples/sample-report.md` (also in this
   skill's directory): one section per check, PASS/FAIL, offending rows, and the
   one-line fix recommendation. Never propose changing the data silently —
   billing data corrections are a human decision.
