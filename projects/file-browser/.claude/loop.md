<!--
  What `/loop 2m` runs in this repo (Level 7, "/loop — overview").
  Vigilance, not completion: `/loop` re-runs this prompt on an interval (or
  self-paced when the interval is omitted). Stop: Esc for a self-paced loop;
  a fixed-interval loop is a scheduled task — Esc does not stop it, ask Claude
  to cancel it (it also expires after 7 days). A scheduled `/goal …` arrives as
  plain text and sets no goal, so this loop only REPORTS — hand the fix to
  `/goal` yourself. Everything below is read-only so the planted demo states
  survive.
-->
Each iteration, do exactly three things and edit nothing:

1. Run `npm test` (the adapter-parity check). If it is red, diagnose only the
   FIRST failing assertion in one sentence — do not fix it.
2. Grep `src/lib/` for an upward import (`from 'react'`, `/state/`,
   `/components/`) and `src/` for a banned API (`fetch(`, `localStorage`,
   `createWritable`). Report `file:line` for each hit — do not fix them.
3. Print one status line: `parity: <green|red> · layer violations: <n> · banned APIs: <n>`.

If nothing changed since the previous iteration, say "no change" and stop there.
