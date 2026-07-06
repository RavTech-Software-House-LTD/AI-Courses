# Concept Pack — bmad-habit-demo

This document is the single source of product intent for every BMAD workflow run in this
repo. Workflows should treat it as the stakeholder's answers given up front.

## Product

A **personal habit tracker** — a small full-stack web app. A user defines habits
(e.g. "morning run", "read 20 minutes"), checks them off each day, and watches
their **streaks** grow.

- Single user, single device. **No auth, no accounts, no social features, no mobile app.**
- Local-first: all data stays in a local database.

## MVP scope fence

1. **Habit CRUD** — create, rename, archive a habit (name + optional emoji).
2. **Daily check-in** — today's list; tap to mark a habit done for today; undo.
3. **Streaks (flagship)** — for each habit show the **current streak**: the number of
   consecutive days, ending today or yesterday, on which the habit was completed.

Anything else (reminders, weekly stats, charts, sharing, multi-user) is **out of scope**
for MVP and should be listed as future work, not planned.

## Flagship feature: streaks — required behavior

- Marking a habit done today extends the streak shown immediately.
- A **missed day breaks the streak**: if the habit was not completed yesterday
  (in the user's timezone) and not yet today, the current streak is 0.
- If the habit was completed yesterday but not yet today, the streak is still alive
  (shown as "at risk") — it counts the run ending yesterday.
- **Day boundaries are computed in the user's IANA timezone**, which is an explicit
  parameter of the streak computation — never the server's local time.
- Completing a habit twice on the same day counts once (idempotent).
- Edge cases that must be covered by requirements and tests: timezone day-boundaries
  (client near midnight), missed-day reset, same-day idempotency, DST transitions.

## Technical constraints (fixed — do not revisit)

- **Frontend:** React + Vite, tests with **Vitest**.
- **Backend:** Node.js + **Express** JSON API.
- **Storage:** SQLite via **better-sqlite3** (single local file).
- **Determinism:** the streak logic must take an **injectable clock** ("now") and an
  **explicit timezone parameter** so tests are deterministic — no direct `new Date()`
  in domain logic.
- Monorepo layout: `api/` (Express) + `web/` (React); plain npm workspaces are fine.

## Story shaping (for epic/story creation)

- **Story 1.1 must be a vertical slice of the streaks feature end-to-end, including the
  minimal project scaffold** (Vite app, Express API, SQLite schema, test setup): mark a
  habit done today via the API and see the correct current streak, with the streak
  domain logic fully unit-tested (timezone, missed-day, idempotency cases).
- Subsequent stories build out habit CRUD, the check-in UI, and at-risk streak states.

## Success criteria (MVP)

- `npm test` green, including streak edge-case tests.
- Manual smoke: create habit → mark done today → current streak = 1; mark again → still 1.
