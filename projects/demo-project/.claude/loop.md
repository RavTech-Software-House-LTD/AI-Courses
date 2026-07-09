# Maintenance loop — what a bare `/loop` runs in this repo (slides 9-10)

Each iteration, in order, **read-only** (safe to leave running during class):

1. Run `uv run pytest -q`. If anything fails, diagnose the FIRST failure in
   one short paragraph (file:line + likely cause). Do not edit anything.
2. Grep `src/` for new float-used-for-money violations (CLAUDE.md Forbidden
   #1). Report any hit as `file:line` — but do not fix it: the planted demo
   states (`src/webhooks/stripe.py`, `src/billing/api.py:32`) must stay.
3. Report one status line: `tests: <pass/fail> · money violations: <n>`.

If nothing changed since the last iteration, say "no change" and stop there —
don't re-derive the same report.
