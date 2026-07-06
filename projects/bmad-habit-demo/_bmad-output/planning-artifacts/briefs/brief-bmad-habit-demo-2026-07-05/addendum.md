---
title: "Addendum — Personal Habit Tracker Product Brief"
created: 2026-07-05
updated: 2026-07-05
---

# Addendum

Depth that belongs in downstream documents (PRD, architecture, solution design, Story 1.1 test plan) rather than in the brief itself. Source: phase-1 brainstorming conclusions (`_bmad-output/brainstorming/brainstorm-streak-mechanics-2026-07-05/brainstorm-intent.md`) plus the concept pack.

## Streak State Machine (4 states, 5 transitions)

Evaluation order, given (completionDates, ianaTz, now):

1. Today completed → **ACTIVE** (run ending today)
2. Else yesterday completed → **AT_RISK** (run ending yesterday)
3. Else any history → **BROKEN** (0)
4. Else → **NOT_STARTED**

Transitions:

- `check-in(today)`: NOT_STARTED/BROKEN → ACTIVE(1); AT_RISK(n) → ACTIVE(n+1). The +1 must land in the same interaction — no refresh (functional requirement).
- `undo(today)`: recompute; the state falls back to AT_RISK if yesterday was completed, else BROKEN/NOT_STARTED. Undoing today can never damage the yesterday-anchored run.
- Time-driven transitions occur only at local midnight (ACTIVE → AT_RISK → BROKEN). No cron, no timers: recompute on read, plus UI recompute on `visibilitychange`.
- No repair path: BROKEN exits only via a fresh check-in starting at 1.

Notes:

- `now` is an input, not ambient — the streak is a pure function; tests are plain declarative data.
- The streak counts calendar days, not 24-hour windows: completing at 23:59 then 00:01 is legitimately two days.
- The domain function returns `{state, length}`, not a bare number — encoding state in the type stops the UI from re-deriving (and mis-deriving) it.
- Core invariant: **"recompute, don't adjust"** — every write recomputes; nothing ever adjusts a stored number.

## Data Model & API

- Completions table: `UNIQUE(habit_id, local_date)`. Double check-in is a natural no-op via `INSERT OR IGNORE` — idempotency is a DB guarantee, not app-layer politeness.
- Write-time date stamping: store local `YYYY-MM-DD` computed from the client timezone at completion time; readers never re-convert retroactively. Rule: "a day counts in the timezone you completed it in." (Strava precedent; prevents the Apple-Watch fly-east ring loss by construction.)
- Undo = delete the (habit, date) fact and recompute — no compensating counter arithmetic, no undo-specific streak code.
- Exactly one canonical streak implementation, server-side, in one pure domain module (`streak.ts`) — not smeared across SQL, routes, and React.
- API shape: `GET /habits` returns `{currentStreak, state}` per habit (add `bestStreak` if that lands in scope); `POST /habits/:id/checkins` idempotent; `DELETE /habits/:id/checkins/:date`.
- Wire format: IANA timezone name + ISO `YYYY-MM-DD`, nothing else. Timezone travels as an explicit parameter on every call (query for GET, body for POST) — stateless and testable. Auto-detected client-side via `Intl.DateTimeFormat().resolvedOptions().timeZone`; no settings screen.
- No streak caching: a pure function of inputs means invalidation bugs are impossible; recomputing per read takes microseconds on SQLite.
- Explicit non-requirement: no cron, no midnight timers, no cache invalidation — the architecture is schedulerless.
- Free future win: the completions table already doubles as a clean CSV export for data portability.

## Edge-Case Inventory (with resolutions)

| Edge case | Resolution |
|---|---|
| Client near midnight (tap 23:59:58, arrives 00:00:01) | Date computed from client-supplied tz + injectable now, never the server wall clock. Top real-world failure mode — prioritize in the test plan. |
| DST spring-forward / fall-back | Operate on calendar dates via a tz-aware library; a 23h/25h day is one calendar day; "yesterday" is calendar-day subtraction in the user tz, never now − 86400s. |
| Travel (NYC → Tokyo) | Write-time date stamping — history is never reinterpreted. |
| Double-tap race | UNIQUE constraint + `INSERT OR IGNORE`. |
| Undo after midnight (complete 23:50, undo 00:10) | Undo targets the completion date explicitly (DELETE by date), never "whatever today is now." |
| Leap day, year boundary | Must count as consecutive; the library handles it, but pin the behavior with unit tests. |
| Invalid/deprecated tz string | Validate IANA tz, return 400; the streak endpoint must never 500 on bad tz. |
| Future-dated check-in | Reject with 400 when the date is after today in the supplied tz. |
| Archive mid-streak | Completion rows stay; streak preserved in data, invisible in UI; unarchive restores. No warning modal — archive is reversible. |
| Never-completed habit | NOT_STARTED, not broken — grey dash, no zero-shaming. |
| App open across midnight | Recompute on window focus / `visibilitychange`; otherwise the UI shows a stale "active". |
| Client clock skew/tampering | Accepted risk (a single-user, local-first app trusts the client) — recorded in the brief, not a requirement. |

Test budget: each state × transition plus tz/DST/leap/year edges ≈ **20 unit tests** — a concrete, finite matrix for Story 1.1.

## UI & State Communication

- Design at-risk first, not as a variant of active — it is the most commonly seen state and the one moment the UI can change today's behavior.
- Visual vocabulary: active = solid flame + count; at-risk = amber hollow flame + count; broken = grey 0 (with best-streak subtext if best-streak lands in scope); not-started = grey dash.
- Color is never the only channel: icon shape + text label per state (color-blind accessibility) — a requirement now, not polish.
- The count never silently includes today: active shows the run ending today; at-risk shows the run ending yesterday, labeled so — the *same number* as before, with only the glyph and copy changing.
- Microcopy set: "Done today" / "Check in to keep your 12-day streak" / "Streak ended" (+ "best was 30" if best-streak ships) / dash for not-started.
- Everything lives on the daily-list rows (emoji + name + streak + state); no detail screens. Answer "is my streak alive?" within one second of page load.
- Today's checked state unmistakable at a glance: checkmark + dimmed row.
- Undo affordance: tapping a done habit toggles it off — instant, no modal; re-tap restores. Only today is undoable.
- Broken state leads with the restart action; the zero is secondary and quiet — no "YOU LOST YOUR STREAK" modal.
- Empty state teaches the mechanic in one sentence: "add a habit, do it daily, watch the streak grow."
- Design the row layout for 4 digits so a 1000-day streak doesn't break the UI.

## Motivation & Psychology Stance

- The streak's job: convert abstract intention into a concrete daily score — "make me not want to skip today." Loss aversion is the engine; show the number prominently so there is something at stake.
- Secondary job: identity evidence ("I am a person who runs daily") — which is why honesty of the metric matters; undo protects data honesty.
- Anti-job: never manufacture anxiety — no guilt modals, no red alarms, no notifications in MVP; at-risk reads as reassurance.
- Fixed, predictable rules are the ethical stance — deliberately no variable reward; clarity of the break rule beats leniency (Wordle lesson); make the rule discoverable in UI copy.
- Streaks stay private by design — removing the Snapchat anxiety pathology. GitHub deleted streaks because they induced junk commits; here the metric IS the behavior, so the feature uniquely fits.
- The check-in tap is part of the reward loop — one tap, immediate, tactile; the streak increments in the same interaction.

## Deliberate Cuts & Extension Points

The data model (completions by date + pure streak function) must absorb all of these without migration:

- **Best-streak display** — brainstorm leaned yes (one aggregation over already-fetched data; makes the broken state humane), but it sits outside the concept pack's MVP fence, and the brief keeps that fence. Top candidate for PRD-stage inclusion.
- **Grace tokens / streak freeze** — cut; the date-set model supports adding them later with zero migration. If leniency ever ships, frozen days must be visibly marked in the data (Duolingo freeze-inflation lesson).
- **Weekly habits (e.g., 3×/week)** — cut; keep the streak function signature from hard-coding daily-ness beyond repair.
- **Global perfect-day streak** — cut; needs only the existing completions table.
- **Backfill of forgotten days** — **rejected**, not deferred: no backfill keeps streak semantics simple and honest.
- **Milestones (7/30/100), badges, confetti** — amplifiers, not MVP; milestone bolding tagged stretch.
- **7-day dot strip** — stretch if trivial, else future work.
- **Calendar heatmap** — zero model change needed.
- **Bounded "30-day challenge" modes** — future; unbounded is right for MVP.
- 1-year architecture bet: weekly habits and grace days are the two most likely asks. 10-year: isolate all date handling in one module so a Temporal-API swap touches one file; clean JSON streak endpoint so any client (e.g., an e-ink display) can consume it.

## Open Questions — Resolved (headless, per brainstorm recommendations)

| Question | Adopted answer |
|---|---|
| At-risk row: different number or same? | Same number; glyph and copy change only. |
| Where does tz travel? | Explicit param on every API call (query for GET, body for POST). |
| Reject future-dated check-ins? | Yes — 400 when after today in the supplied tz. |
| Warn when archiving a live streak? | No — archive is reversible; skip the modal. |
| Streak display ceiling? | Design row layout for 4 digits. |
| Midnight rollover while app open? | Recompute on `visibilitychange`. |
| Best-streak in MVP? | Deferred to future work (fence override of the brainstorm's lean-yes; revisit at PRD). |
