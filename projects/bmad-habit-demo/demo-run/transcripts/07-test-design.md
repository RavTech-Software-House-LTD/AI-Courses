# 07-test-design

## Command
```
claude -p @demo-run/inputs/prompts/07-test-design.md --permission-mode acceptEdits --allowedTools Bash(uv:*)
```

## Driving prompt

Use the bmad-testarch-test-design skill. Run fully autonomously: this is a non-interactive runner — whenever the workflow presents a menu, elicitation option, or confirmation, choose the recommended/default option and continue; never wait for user input.

Scope:

- Focus on Epic 1 (the streaks vertical slice) from the epics document under _bmad-output/planning-artifacts/ (discover exact filename), with the PRD and architecture as context.
- Risk emphasis (stakeholder priorities): timezone day-boundary correctness (IANA tz as explicit parameter), missed-day streak reset, same-day idempotency, DST transitions, and the client-clock-vs-server-clock question.
- The architecture pins an injectable clock for the streak domain logic — the test design should exploit it for deterministic unit tests.

## Output

Exactly 54 scenario rows in the document — matches the declared 29 + 19 + 6 split. The workflow is complete.

`★ Insight ─────────────────────────────────────`
- **Priority ≠ cost here.** P0 landed at 54% of scenarios — five times the usual guideline — and that's correct for this epic: priority tracks *risk*, and the risk mass sits in a score-9 flagship failure mode whose mitigations are stakeholder-mandated (the addendum's ~20-case matrix is literally an acceptance criterion). Each plain-data unit case costs minutes, so a fat P0 tier is cheap insurance, not gold-plating.
- **Strict criteria caught my own inflation.** Four scenarios initially marked P0 (travel reinterpretation, the clock-tick pin, determinism, write-failure UX) were linked to risks scoring only 2–4. The checklist's rule — P0 requires a linked risk ≥6 — forced honest demotion to P1. That discipline is the whole point of scoring risks before assigning priorities, in that order.
- **A skipped config is a decision worth recording.** TEA config had `tea_use_playwright_utils: true`, but the architecture's AD-1/SM-1 fence bans Playwright from both workspaces. Loading those fragments would have steered the design toward stack-violating recommendations — the progress file records why they were deliberately not loaded, so a future validate/edit run doesn't "fix" it.
`─────────────────────────────────────────────────`

## Completion Report — Test Design for Epic 1

**Mode:** Epic-Level, fully autonomous (sequential single-worker output; all menus resolved to defaults).

**Deliverables:**
- `_bmad-output/test-artifacts/test-design-epic-1.md` — the test design (risk register, NFR plan, 54-scenario coverage matrix, execution strategy, gates, mitigation plans)
- `_bmad-output/test-artifacts/test-design-progress.md` — full workflow audit trail, marked completed

**Key risks (your five emphasis areas all landed in the high tier):**

| Risk | Score | Where it's pinned |
|---|---|---|
| R1 Wrong-day crediting at day boundary (tz/near-midnight) | **9 — BLOCK** | Three levels: web unit (`todayLocalDate` at 23:59 non-UTC), API (window + 00:00:01 race), domain (cross-tz + 23:59/00:01 consecutiveness) |
| R2 DST transitions break continuity | 6 | Domain matrix: spring-forward, fall-back, leap day, year boundary — all fixed-clock |
| R3 Missed-day reset dishonest | 6 | Full state-machine unit coverage + midnight-materializes-on-read API test |
| R4 Idempotency not a storage guarantee | 6 | Duplicate-POST row-count test + `ORDER BY` repository pin |
| R5 Undo deletes the wrong day | 6 | `completedToday`-verbatim component test + undo-after-midnight API test |

The client-clock-vs-server-clock question resolved as a **design answer, not a test answer** (R10, score 2, documented): the two-date window absorbs ±1 day of disagreement; beyond that is the PRD's accepted trusted-client risk.

**How the injectable clock was exploited:** every time-passage scenario — midnight transitions, DST, undo-after-midnight — is expressed as two `now` values passed to the same pure function or fake clock, so the entire suite is deterministic and runs in-process on every PR in under a minute. No E2E tier exists, deliberately: supertest against the real app factory + `:memory:` SQLite is already full-stack minus the browser, and the browser-only risk lives in one unit-testable helper.

**Gate thresholds:** P0 100% (R1's pins green before Story 1.1/1.3 merge), P1 ≥95% (any flake is itself a defect per NFR-5), 100% branch coverage on `streak.ts`/`dates.ts`, zero 5xx in the negative suite.

**Open items for your review:** (1) NFR-1b — "no perceptible latency" is an UNKNOWN threshold; decide whether to pin a recompute budget or keep it manual-only. (2) The P0-share deviation rationale in the coverage plan note. Recommended next step when you're ready: run `*atdd` to scaffold the failing P0 tests for Story 1.1.
