# 01-brainstorming

## Command
```
claude -p @demo-run/inputs/prompts/01-brainstorming.md --permission-mode acceptEdits --allowedTools Bash(uv:*)
```

## Driving prompt

Use the bmad-brainstorming skill in HEADLESS mode. This is a non-interactive runner — there is no user message stream; do not ask questions.

Structured payload:

- topic: Streak mechanics for a minimal personal habit tracker (MVP): how streaks should behave, break, and motivate; edge cases — timezone day boundaries, missed-day reset, same-day idempotency, DST transitions; and how the UI should communicate streak state (active / at-risk / broken).
- goal: Feed Phase-1 Analysis for the bmad-habit-demo project — the product brief will draw directly on this session's conclusions.
- context: demo-run/inputs/concept.md
- artifacts: intent

## Output

The headless brainstorming run is complete. The session generated **106 ideas across 12 techniques** (First Principles, Job To Be Done, Chaos Engineering, Assumption Reversal, Cross-Pollination, Empathy Map, Worst Possible Idea, Decision Tree Mapping, Failure Analysis, SCAMPER, Question Storming, Time Horizon Ladder), synthesized into 7 core conclusions, all captured in the memlog (126 entries, status `complete`). The requested `intent` artifact was produced by a subagent from the memlog alone and verified.

The conclusions the product brief can build on directly:

1. **Streak is a pure derived value** — `f(completionDates, ianaTz, now) → {state, length, best}`; never stored or incremented, so every edge case becomes a unit test of one function.
2. **Storage** — completions as `UNIQUE(habit_id, local_date)` rows with the local date stamped at write time from client-supplied timezone; idempotency, undo, DST, and travel semantics all fall out of that shape.
3. **Four display states, not three** — not-started, active, at-risk, broken; at-risk is the most-seen state and its count is the run ending *yesterday*, never silently including today.
4. **Hard-reset break rule** for MVP, with the data model deliberately absorbing future grace days / weekly habits / perfect-day streaks without migration.
5. **Schedulerless architecture** — the only time-driven transitions (active → at-risk → broken) happen implicitly at local midnight; recompute on read, no cron/timers/caching.
6. **Top risk is the midnight/timezone boundary** — client sends IANA tz per request, server validates and computes; a ~20-case test matrix is pinned for Story 1.1.
7. **Motivation stance** — gentle loss aversion: positive at-risk copy, restart-first broken state paired with best-streak, state legible via icon + color + text.

`★ Insight ─────────────────────────────────────`
- The single highest-leverage finding is that **"recompute, don't adjust"** collapses most listed edge cases (idempotency, undo-after-midnight, DST) from *features to build* into *test cases of one pure function* — which is exactly what the concept pack's injectable-clock constraint was hinting at.
- Failure analysis of real products (Apple Watch ring loss when flying east, Wordle midnight complaints) converged on the same answer as first-principles reasoning: **stamp the local date at write time, never reinterpret history** — independent convergence like that is a strong signal for the brief.
`─────────────────────────────────────────────────`

```json
{
  "status": "complete",
  "intent": "brainstorm",
  "memlog": "_bmad-output/brainstorming/brainstorm-streak-mechanics-2026-07-05/.memlog.md",
  "intent_doc": "_bmad-output/brainstorming/brainstorm-streak-mechanics-2026-07-05/brainstorm-intent.md",
  "assumptions": [
    "No techniques were specified in the payload; 12 techniques were selected from the catalog to cover technical, experiential, product, failure-mode, and wildcard domains.",
    "artifacts: intent — only brainstorm-intent.md was produced; the HTML keepsake was intentionally skipped."
  ],
  "external_handoffs": []
}
```
