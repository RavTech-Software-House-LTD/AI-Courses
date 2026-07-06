---
title: "Addendum — PRD: Personal Habit Tracker (bmad-habit-demo)"
created: 2026-07-05
updated: 2026-07-05
---

# Addendum

Depth that belongs in downstream documents (architecture, solution design, UX spec, Story 1.1 test plan) rather than in the PRD itself. Carried forward from the product-brief addendum (`_bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/addendum.md`) and re-anchored to PRD FR IDs.

## Data Model & API Shape (for `bmad-architecture`)

- Completions table: `UNIQUE(habit_id, local_date)`. Double check-in is a natural no-op via `INSERT OR IGNORE` — idempotency (FR-8) is a database guarantee, not app-layer politeness.
- Write-time date stamping (FR-13): store local `YYYY-MM-DD` computed from the client timezone at completion time; readers never re-convert retroactively. Rule: "a day counts in the timezone you completed it in" (Strava precedent; prevents the Apple-Watch fly-east ring loss by construction).
- Undo (FR-9) = delete the (habit, local_date) fact and recompute — no compensating counter arithmetic, no undo-specific streak code.
- Exactly one canonical streak implementation, server-side, in one pure domain module (e.g., `streak.ts`) — not smeared across SQL, routes, and React. Signature: `f(completionDates, ianaTz, now) → {state, length}` (FR-11).
- API shape: `GET /habits` returns `{currentStreak, state}` per habit; `POST /habits/:id/checkins` idempotent, body carries the client-computed target `date` + `timezone`; `DELETE /habits/:id/checkins/:date` (explicit date — the undo-after-midnight guarantee in FR-9 depends on this).
- Check-in validation window (FR-10): accept target date = server-today or server-yesterday evaluated in the supplied tz (yesterday exists solely for the near-midnight race); reject future dates and anything 2+ days past with 400.
- Wire format: IANA timezone name + ISO `YYYY-MM-DD`, nothing else. Timezone travels as an explicit parameter on every call — query for GET, body for POST (FR-12). Auto-detected client-side via `Intl.DateTimeFormat().resolvedOptions().timeZone`; no settings screen.
- No streak caching (FR-11): a pure function of inputs means invalidation bugs are impossible; recomputing per read takes microseconds on SQLite at single-user scale.
- Explicit non-requirement: no cron, no midnight timers, no cache invalidation — the architecture is schedulerless (FR-19).
- Free future win: the Completions table already doubles as a clean CSV export for data portability.

## Edge-Case Test Matrix (for Story 1.1 test plan)

Test budget: each state × transition plus the calendar edges ≈ **20 unit tests**, all expressible as plain data against the pure function (NFR-5).

| # | Edge case | Resolution | Verifies |
|---|---|---|---|
| 1 | Client near midnight (tap 23:59:58, arrives 00:00:01) | Request carries the client-computed date; server accepts it inside the today-or-yesterday window and credits the day the user experienced. Top real-world failure mode — prioritize. | FR-7, FR-10, FR-12, FR-13 |
| 2 | DST spring-forward (23h day) | One calendar day; runs spanning it unbroken. | FR-21 |
| 3 | DST fall-back (25h day) | One calendar day; runs spanning it unbroken. | FR-21 |
| 4 | Travel (NYC → Tokyo) | Write-time date stamping — history never reinterpreted. | FR-13 |
| 5 | Double-tap race | UNIQUE constraint + `INSERT OR IGNORE`; exactly one Completion, no user-visible error. | FR-8 |
| 6 | Undo after midnight (complete 23:50, undo 00:10) | Undo deletes by explicit date, never "whatever today is now." | FR-9 |
| 7 | Leap day (Feb 28 → 29 → Mar 1) | Consecutive; pin with unit tests. | FR-21 |
| 8 | Year boundary (Dec 31 → Jan 1) | Consecutive; pin with unit tests. | FR-21 |
| 9 | Invalid/deprecated tz string | Validate IANA tz → 400; never 500. | FR-22, NFR-4 |
| 10 | Future-dated check-in | 400 when date is after today in the supplied tz. | FR-10 |
| 11 | Backfill attempt (2+ days past) | 400 — rejected by design. Yesterday-dated is accepted (race window; crafted use falls under trusted-client risk). | FR-10 |
| 12 | Archive mid-streak, later unarchive | Completion rows stay; streak preserved in data, invisible in UI; unarchive restores honestly. | FR-3, FR-4 |
| 13 | Never-completed habit | Not Started, not Broken — grey dash, no zero. | FR-17 |
| 14 | App open across midnight | Recompute on window focus / `visibilitychange`; otherwise stale "Active". | FR-19, FR-20 |
| 15 | Same-day double check-in (sequential) | No-op success; streak unchanged. | FR-8 |
| 16 | At Risk + check-in | n → Active n+1 in same interaction. | FR-15, FR-18 |
| 17 | Broken/Not Started + check-in | → Active 1. | FR-16, FR-17, FR-18 |
| 18 | Active at 23:59, read at 00:01 | → At Risk, same length, no scheduler. | FR-19 |
| 19 | At Risk, another midnight passes | → Broken 0 on next read. | FR-16, FR-19 |
| 20 | 23:59 + 00:01 completions | Two legitimate consecutive days (calendar days, not 24h windows). | FR-21 |
| — | Client clock skew/tampering | Accepted risk (single-user, local-first trusts the client) — recorded, not tested. | Assumptions Index |

## UI & State Communication (for `bmad-ux`)

- Design At Risk first, not as a variant of Active — it is the most commonly seen state and the one moment the UI can change today's behavior (FR-15).
- Visual vocabulary: Active = solid flame + count; At Risk = amber hollow flame + count; Broken = grey 0; Not Started = grey dash.
- Color is never the only channel: icon shape + text label per state (FR-23) — a requirement now, not polish.
- The count never silently includes today: Active shows the run ending today; At Risk shows the run ending yesterday, labeled so — the *same number* as before, with only the glyph and copy changing (FR-15).
- Proposed microcopy set (final wording owned by UX — PRD Open Question 2): "Done today" / "Check in to keep your 12-day streak" / "Streak ended — a missed day resets to 0" / grey dash for Not Started. The Broken copy carries the break rule so it is discoverable in the UI, never learned by surprise (FR-16, Wordle lesson).
- Row ordering: stable creation order assumed for MVP; whether At Risk should sort first is UX's call (PRD Open Question 3). Checking in must never reshuffle the list mid-interaction (FR-6).
- Everything lives on the Daily List rows (emoji + name + streak + state); no detail screens (FR-6). Answer "is my streak alive?" within one second of page load (NFR-1).
- Today's checked state unmistakable at a glance: checkmark + dimmed row (FR-6).
- Undo affordance: tapping a done habit toggles it off — instant, no modal; re-tap restores. Only today is undoable (FR-9).
- Broken state leads with the restart action; the zero is secondary and quiet — no "YOU LOST YOUR STREAK" modal (FR-16).
- Empty state teaches the mechanic in one sentence: "add a habit, do it daily, watch the streak grow" (FR-6).
- Design the row layout for 4 digits so a 1000-day streak doesn't break the UI (NFR-2).

## Motivation & Psychology Stance (product rationale)

- The streak's job: convert abstract intention into a concrete daily score — "make me not want to skip today." Loss aversion is the engine; show the number prominently so there is something at stake.
- Secondary job: identity evidence ("I am a person who runs daily") — which is why honesty of the metric matters; Undo protects data honesty.
- Anti-job: never manufacture anxiety — no guilt modals, no red alarms, no notifications in MVP; At Risk reads as reassurance (§5 Non-Goals, SM-C1).
- Fixed, predictable rules are the ethical stance — deliberately no variable reward; clarity of the break rule beats leniency (Wordle lesson); make the rule discoverable in UI copy.
- Streaks stay private by design — removing the Snapchat anxiety pathology. GitHub deleted streaks because they induced junk commits; here the metric IS the behavior, so the feature uniquely fits.
- The check-in tap is part of the reward loop — one tap, immediate, tactile; the streak increments in the same interaction (FR-7, FR-18).

## Deliberate Cuts & Extension Points (architecture bets)

The data model (completions by date + pure streak function) must absorb all deferred items in PRD §6.2 without migration:

- **Best-streak display** — deferred by stakeholder decision at PRD stage (fence wins over the brainstorm's lean-yes). When revisited: one aggregation over already-fetched data; would add `bestStreak` to `GET /habits` and a "best was 30" subtext to the Broken state.
- **Grace tokens / streak freeze** — the date-set model supports adding them with zero migration. If leniency ever ships, frozen days must be visibly marked in the data (Duolingo freeze-inflation lesson).
- **Weekly habits (e.g., 3×/week)** — keep the streak function signature from hard-coding daily-ness beyond repair.
- **Global perfect-day streak** — needs only the existing completions table.
- **Milestones (7/30/100), badges, confetti** — amplifiers, not MVP; milestone bolding tagged stretch.
- **7-day dot strip** — stretch if trivial, else future work.
- **Calendar heatmap** — zero model change needed.
- **Bounded "30-day challenge" modes** — future; unbounded is right for MVP.
- 1-year architecture bet: weekly habits and grace days are the two most likely asks. 10-year: isolate all date handling in one module so a Temporal-API swap touches one file; clean JSON streak endpoint so any client (e.g., an e-ink display) can consume it.
- **Backfill** is rejected, not deferred — no extension point is reserved for it (PRD §5).
