---
title: "Brainstorm Intent: Streak Mechanics for Minimal Habit Tracker MVP"
date: 2026-07-05
source: _bmad-output/brainstorming/brainstorm-streak-mechanics-2026-07-05/.memlog.md
session_mode: autonomous/headless
downstream: bmad-product-brief
---

# Streak Mechanics — Session Intent

Topic: how streaks behave, break, and motivate in a minimal personal habit tracker MVP; edge cases (timezone day boundaries, missed-day reset, same-day idempotency, DST); how the UI communicates streak state.

## Core Conclusions (7 synthesis insights)

1. **CORE** — The streak is a pure derived value: `f(completionDates, ianaTz, now) -> {state, length, best}`. Never stored, never incremented. Every edge case becomes a unit test of one function.
2. **STORAGE** — Completions are `UNIQUE(habit_id, local_date)` rows; the local date is stamped at write time from client-supplied tz. Idempotency, undo, DST, and travel semantics all fall out of this shape (Strava precedent).
3. **STATES** — Four display states, not three: not-started, active, at-risk, broken. At-risk is the most-seen and most valuable state; its count is the run ending *yesterday*, never silently including today.
4. **BREAK RULE** — Hard reset: honest and predictable. No grace/freeze in MVP, but the data model deliberately absorbs grace days, weekly habits, and perfect-day streaks later without migration.
5. **TIME** — The only time-driven transitions are ACTIVE → AT_RISK → BROKEN at local midnight. No cron, no timers, no caching; recompute on read, plus UI recompute on `visibilitychange`.
6. **RISK** — The top real-world failure mode is the midnight/tz boundary (client near midnight, travel, DST). Client auto-detects and sends IANA tz per request; server validates and computes. ~20-case unit-test matrix pinned for Story 1.1.
7. **MOTIVATION** — Leverage loss aversion gently: at-risk copy is positive ("keep your 12-day streak"), broken leads with restart plus best-streak, state is legible via icon + color + text (a11y). Never punitive.

## Streak Semantics & State Machine

- Definition: streak = length of the maximal run of consecutive local dates ending today or yesterday; the *or-yesterday* clause is exactly what creates the at-risk state.
- Atomic domain fact: "habit H completed on local date D" — dates are truth, not raw timestamps needing reinterpretation. Day identity is a function of (instant, IANA timezone).
- Formal state machine (4 states, 5 transitions — diagram it in the brief):
  - today done → ACTIVE(run ending today); else yesterday done → AT_RISK(run ending yesterday); else any history → BROKEN(0); else NOT_STARTED.
  - check-in(today): NOT_STARTED/BROKEN → ACTIVE(1); AT_RISK(n) → ACTIVE(n+1) — the +1 must land in the same interaction, no refresh (functional requirement).
  - undo(today): recompute → falls back to AT_RISK if yesterday done, else BROKEN/NOT_STARTED; undoing today can never damage the yesterday-anchored run.
  - Time-driven transitions occur only at local midnight (ACTIVE → AT_RISK → BROKEN); test with injected clocks straddling the boundary.
  - No repair path: BROKEN exits only via a fresh check-in starting at 1.
- `now` is an input, not ambient — injectable clock makes the streak a pure function; determinism for free; tests are plain declarative data (no monkeypatching `Date.now`).
- Streak counts calendar days, not 24-hour windows: completing 23:59 then 00:01 is legitimately two days — correct behavior, not a bug.
- Best-streak is a sibling derived value (max run over full history); needed by the broken-state UI. Lean yes on MVP scope: one aggregation over data already fetched, and it is what makes the broken state humane.
- Core invariant sentence for the brief: **"recompute, don't adjust"** — every write recomputes; nothing ever adjusts a stored number.

## Data Model & API

- Completions table keyed `UNIQUE(habit_id, local_date)`; double check-in is a natural no-op at the DB layer (`INSERT OR IGNORE` makes idempotency a DB guarantee, not app-layer politeness).
- Write-time date stamping: store local `YYYY-MM-DD` computed from client tz at completion time; readers never re-convert timezones retroactively. Rule: "a day counts in the tz you completed it in."
- Undo = delete the (habit, date) fact and recompute — no compensating counter arithmetic, no undo-specific streak code.
- Exactly one canonical streak implementation (server); client only renders, never re-derives. Streak logic lives in one pure domain module (`streak.ts`), not smeared across SQL/routes/React.
- Domain function returns `{state, length}`, not a bare number — encoding state in the type stops the UI from re-deriving (and mis-deriving) it.
- API shape: `GET /habits` returns `{currentStreak, state, bestStreak}` per habit; `POST /habits/:id/checkins` idempotent; `DELETE /habits/:id/checkins/:date`.
- Wire format: IANA tz name + ISO `YYYY-MM-DD`, nothing else (never `Date.toString()` locale strings).
- tz auto-detected via `Intl.DateTimeFormat().resolvedOptions().timeZone` and sent per request — no settings screen, zero-config.
- No streak caching: pure function of inputs means invalidation bugs are impossible; recompute per read is microseconds on SQLite.
- Explicit non-requirement: no cron, no midnight timers, no cache invalidation — recompute-on-read makes the architecture schedulerless.
- Free future win: the completions table is already a clean CSV export for data portability.

## Edge-Case Inventory (with resolutions)

- **Client near midnight**: tap at 23:59:58 arrives server-side 00:00:01 — date computed from client-supplied tz + injectable now, never the server wall clock. Top real-world failure (Wordle complaints cluster here); prioritize in the test plan.
- **DST spring-forward** (02:30 doesn't exist) / **fall-back** (01:30 twice): operate on calendar dates only via a tz-aware library; a 23h/25h day is still exactly one calendar day; ambiguous wall times still map to one date. "Yesterday" is calendar-day subtraction in the user tz, never now − 86400s.
- **Travel** (NYC → Tokyo, local "today" jumps): write-time date stamping means history is never reinterpreted (prevents the Apple-Watch fly-east ring loss by construction).
- **Double-tap race**: UNIQUE constraint + `INSERT OR IGNORE`.
- **Undo after midnight** (complete 23:50, undo 00:10): undo targets the completion date explicitly (DELETE by date), never "whatever today is now."
- **Leap day** (Feb 28 → 29 → Mar 1) and **year boundary** (Dec 31 → Jan 1) must count consecutive — library handles it, but pin unit tests.
- **Invalid/deprecated tz string**: API validates IANA tz, returns 400; streak endpoint must never 500 on bad tz.
- **Future-dated check-ins**: reject with 400 when date is after today in the supplied tz.
- **Archive mid-streak**: habit leaves the daily list, completion rows stay; streak preserved in data, invisible in UI; unarchive restores. No warning modal — archive is reversible.
- **Never-completed habit**: NOT_STARTED, not broken — grey dash, no zero-shaming.
- **App open across midnight**: recompute on window focus / `visibilitychange`, else a stale "active" shows.
- **Client clock skew/tampering**: single-user local-first MVP trusts the client — record as an accepted risk in the brief, not a requirement.
- Test budget: each state × transition plus tz/DST/leap/year edges = **~20 unit tests** — a concrete, finite test matrix for Story 1.1.

## UI & State Communication

- Design at-risk first, not as a variant of active — users open the app once a day, usually evening, so at-risk is the most commonly seen state and the one moment the UI can change today's behavior.
- Visual vocabulary: active = solid flame + count; at-risk = amber hollow flame + count; broken = grey 0 with best-streak subtext; not-started = grey dash.
- Color is never the only channel: icon shape + text label per state (color-blind a11y) — write as an a11y requirement now.
- The count never silently includes today: active shows the run ending today; at-risk shows the run ending yesterday, labeled so — pin in the spec. At-risk shows the *same number* as before, glyph and copy change only.
- Microcopy set: "Done today" / "Check in to keep your 12-day streak" / "Streak ended — best was 30" / dash for not-started.
- Streak number and state live on the daily-list rows (emoji + name + streak + state in one row) — the entire MVP UI is one list, no detail screens. Answer "is my streak alive?" within one second of page load.
- Today's checked state unmistakable at a glance: checkmark + dimmed row.
- Undo affordance: tapping a done habit toggles it off — instant, no modal/confirmation; a re-tap restores; the data model makes this loss-proof. Only today is undoable.
- Broken state leads with the restart action ("do it today to start again"); the zero is secondary; quiet and never interrupts (no "YOU LOST YOUR STREAK" modal, no Tamagotchi dead-pet register).
- Empty state teaches the mechanic in one sentence: "add a habit, do it daily, watch the streak grow."
- Design the row layout for 4 digits so a 1000-day streak doesn't break the UI.

## Motivation & Psychology Stance

- The streak's real job: convert abstract intention into a concrete daily score — "make me not want to skip today." Loss aversion is the engine; show the number prominently so there is something at stake.
- Secondary job: identity evidence ("I am a person who runs daily") — which is why honesty of the metric matters; undo protects data honesty.
- Anti-job: never manufacture anxiety — no guilt modals, no red alarms, no notifications in MVP; at-risk reads as reassurance ("streak alive: 12 days, check in today to keep it").
- Pair broken's 0 with best (e.g., "best was 30") so achievement memory survives the reset; best-streak is a permanently retained personal record that never resets (airline-status soft landing).
- Fixed, predictable rules are the ethical stance — deliberately no variable reward; clarity of the break rule beats leniency (Wordle lesson); make the rule discoverable in UI copy.
- Streaks stay private by design (no social) — removes the Snapchat anxiety pathology. GitHub deleted streaks because they induced junk commits; here the metric IS the behavior, so the feature uniquely fits this product.
- The check-in tap is part of the reward loop — one tap, immediate, tactile (Seinfeld "mark an X"), streak increments in the same interaction.

## Deliberate Cuts & Extension Points (data model must absorb without migration)

- **Grace tokens / streak freeze** — cut; date-set model supports adding later with zero migration (say so in the brief). If leniency ever ships, frozen days must be visibly marked in the data (Duolingo freeze-inflation lesson).
- **Weekly habits (e.g., 3x/week)** — cut; keep the streak function signature from hard-coding daily-ness beyond repair.
- **Global perfect-day streak across all habits** — cut; needs only the existing completions table.
- **Backfill of forgotten days** — *rejected*, not deferred: no backfill keeps streak semantics simple and honest; document as a deliberate cut.
- **Milestones (7/30/100), badges, confetti, countdown framing** — amplifiers, not MVP; milestone bolding tagged stretch. Bare number does the MVP job.
- **7-day dot strip next to the number** — stretch goal if trivial, else future work.
- **Calendar heatmap (GitHub-style)** — completions-by-date storage supports it with zero model change.
- **Bounded "30-day challenge" modes** — future; unbounded is right for MVP.
- 1-year architecture bet: weekly habits and grace days are the two most likely asks — the date-set model + pure function absorbs both. 10-year: isolate all date handling in one module so a Temporal-API swap touches one file. Clean JSON streak endpoint so any client (e.g., e-ink display) can consume it.

## Open Questions (with recommended answers)

- At-risk row: different number or same number? → **Same number; glyph and copy change only.**
- Where does tz travel? → **Explicit param on every API call (query for GET, body for POST); stateless and testable.**
- Reject future-dated check-ins? → **Yes: 400 when date is after today in the supplied tz.**
- Warn when archiving a habit with a live streak? → **No: archive is reversible and data preserved; skip the modal.**
- Streak display ceiling? → **Design row layout for 4 digits.**
- Midnight rollover while app is open? → **Minimal yes: recompute on `visibilitychange`.**
- Best-streak in MVP? → **Lean yes: one aggregation over already-fetched data; makes the broken state humane.**
