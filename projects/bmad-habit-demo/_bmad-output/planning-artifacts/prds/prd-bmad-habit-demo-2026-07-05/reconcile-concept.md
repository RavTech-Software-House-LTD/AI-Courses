---
title: "Reconciliation: concept.md vs PRD + addendum"
source: demo-run/inputs/concept.md
artifacts:
  - prd.md
  - addendum.md
created: 2026-07-05
---

# Reconciliation — Concept Pack vs PRD + Addendum

## 1. Source Summary

`concept.md` is the original stakeholder concept pack and the single source of product intent. Its mandates:

- **Product frame:** personal habit tracker; small full-stack web app; single user, single device; no auth, accounts, social, or mobile app; local-first (all data in a local database).
- **MVP scope fence (exactly three features):** (1) Habit CRUD — create, rename, archive (name + optional emoji); (2) Daily check-in — today's list, tap to mark done today, undo; (3) Streaks (flagship) — current streak = consecutive days ending today or yesterday. Everything else (reminders, weekly stats, charts, sharing, multi-user) is out of scope and must be *listed as future work, not planned*.
- **Required streak behaviors (5):** (a) check-in extends streak immediately; (b) missed day breaks the streak → current streak 0; (c) completed yesterday but not today → streak alive, shown "at risk", counts the run ending yesterday; (d) day boundaries computed in the user's IANA timezone as an explicit parameter, never server local time; (e) same-day double completion counts once (idempotent). Edge cases that must appear in both requirements and tests: client-near-midnight timezone boundaries, missed-day reset, same-day idempotency, DST transitions.
- **Fixed technical constraints:** React + Vite + Vitest; Node.js + Express JSON API; SQLite via better-sqlite3 (single local file); injectable clock + explicit timezone parameter, no direct `new Date()` in domain logic; monorepo `api/` + `web/` with npm workspaces.
- **Story shaping:** Story 1.1 = end-to-end vertical slice of streaks including the minimal project scaffold (Vite app, Express API, SQLite schema, test setup); domain logic fully unit-tested (timezone, missed-day, idempotency); subsequent stories = habit CRUD, check-in UI, at-risk states.
- **Success criteria:** `npm test` green incl. streak edge cases; manual smoke: create habit → mark done → streak 1 → mark again → still 1.

## 2. Fence Check (does the PRD stay inside habit CRUD + daily check-in + streaks?)

**Verdict: inside the fence, with elaborations, one borderline addition, and one inherited ambiguity.**

| Fence item | PRD coverage | Status |
|---|---|---|
| Habit create/rename/archive, name + optional emoji | FR-1, FR-2, FR-3, FR-5; emoji optional per glossary and FR-1 | Covered |
| Daily check-in: today's list, tap to mark done, undo | FR-6 (Daily List), FR-7 (Check-in), FR-9 (Undo) | Covered |
| Streaks: current streak, consecutive days ending today or yesterday | Glossary "Current Streak" matches the concept definition verbatim; FR-11–FR-23 | Covered |
| Out-of-scope items listed as future work, not planned | §6.2 explicitly lists reminders/notifications, weekly stats, charts, sharing, multi-user (plus auth, mobile app) as deferred | Covered |

Additions the PRD makes, assessed against the fence:

- **Unarchive (FR-4)** — not in the concept's "create, rename, archive" list. Defensible (archive without unarchive would be destructive-in-practice, and the PRD frames Archive as the reversible non-delete), but it is a scope addition the stakeholder did not ask for. → Low-severity gap G-2.
- **Four-state Streak State model (Not Started / Active / At Risk / Broken)** — elaboration of concept-required behavior ("at risk" is explicitly mandated; Broken = the missed-day-0 rule; Not Started is presentation for never-completed). Inside the fence.
- **FR-10 (reject future/backfill check-ins), FR-22 (invalid timezone → 400), FR-20 (recompute on visibility), FR-23 (icon+color+text legibility)** — hardening/UX elaborations of the three fenced features, not new features. Inside the fence.
- **No new out-of-fence features** were planned: no reminders, stats, charts, sharing, or multi-user anywhere in §6.1 or the FRs.
- **Backfill "rejected, not deferred" (§5, §6.2)** — backfill is not in the concept at all; permanently rejecting it does not contradict the concept's "list as future work" instruction, which applies to the concept's own out-of-scope list. No gap.

## 3. Streak-Behavior Coverage (every required behavior must be an FR)

| # | Concept-required behavior | PRD FR(s) | Test coverage (addendum matrix) | Status |
|---|---|---|---|---|
| a | Check-in extends streak shown immediately | FR-7, FR-18 | #16, #17 | Covered |
| b | Missed day breaks streak → current streak 0 | FR-16 (Broken, length 0; no repair paths) | #17, #19 | Covered |
| c | Completed yesterday, not today → alive, "at risk", counts run ending yesterday | FR-15 (At Risk, run ending yesterday, encouraging copy) | #16, #18 | Covered |
| d | Day boundaries in user's IANA timezone, explicit parameter, never server local time | FR-12 (+ FR-13 write-time stamping, FR-22 validation); glossary "IANA Timezone", "Local Date" | #1, #4, #9 | Covered |
| e | Same-day double completion counts once (idempotent) | FR-8 (at most one Completion per Habit per Local Date; duplicate = no-op success) | #5, #15 | Covered |

Mandated edge cases — must be in requirements AND tests:

| Edge case | Requirement | Test | Status |
|---|---|---|---|
| Timezone day-boundary, client near midnight | FR-7 consequence, FR-12, FR-13 | Matrix #1 (flagged "prioritize") | Covered |
| Missed-day reset | FR-16 | Matrix #17, #19 | Covered |
| Same-day idempotency | FR-8 | Matrix #5, #15; SM-2 | Covered |
| DST transitions | FR-21 (23h/25h days; also leap day, year boundary beyond mandate) | Matrix #2, #3 | Covered |

All five required behaviors are FRs and all four mandated edge cases appear in both requirements and the test matrix. One definitional nit: FR-17 (Not Started) specifies presentation (grey dash) but never states the Current Streak *length* for a never-completed Habit; the concept's rule ("not completed yesterday and not yet today → current streak is 0") implies 0. → Low-severity gap G-4.

## 4. Constraints Check (fixed technical constraints honored?)

| Constraint (concept, fixed) | PRD/addendum | Status |
|---|---|---|
| Frontend: React + Vite, tests with Vitest | PRD §9: "React + Vite frontend (Vitest for tests)" | Honored |
| Backend: Node.js + Express JSON API | PRD §9 | Honored |
| Storage: SQLite via better-sqlite3, single local file | PRD §9; NFR-3; addendum data model | Honored |
| Determinism: injectable clock + explicit timezone parameter; no direct `new Date()` in domain logic | NFR-5 (verbatim intent); glossary "Reference Time"; FR-11; addendum signature `f(completionDates, ianaTz, now) → {state, length}` | Honored |
| Monorepo `api/` + `web/`, npm workspaces | PRD §9: "npm-workspaces monorepo (`api/` + `web/`)" | Honored |

No constraint is revisited, weakened, or substituted. §9 is explicitly labeled "stakeholder-fixed... honor, not revisit." Addendum's `streak.ts` example and Temporal-API 10-year note are illustrative, not constraint changes.

**Story shaping:** PRD §6.1 carries the mandate as a "Story-shaping constraint (stakeholder-fixed)": Story 1.1 = end-to-end vertical slice of Streaks including the minimal project scaffold, check-in via API, correct Current Streak, domain logic fully unit-tested; subsequent stories = Habit CRUD, Check-in UI, At Risk presentation. Survived. However, the concept's parenthetical enumerations — scaffold contents ("Vite app, Express API, SQLite schema, test setup") and the named unit-test dimensions ("timezone, missed-day, idempotency cases") — were compressed to "minimal project scaffold" and "fully unit-tested". The test dimensions are recoverable via SM-1 and the addendum matrix; the scaffold checklist now exists only in the concept. → Low-severity gap G-3.

**Success criteria:** SM-1 (`npm test` green incl. edge-case matrix) and SM-2 (create → check → 1 → check again → still 1) mirror the concept. But see G-1 below.

## 5. Gaps

### G-1 (MEDIUM) — Smoke test "mark again → still 1" collides with tap-as-toggle Undo

The concept requires both (i) "tap to mark a habit done for today; undo" and (ii) manual smoke "mark done today → streak = 1; mark again → still 1". The PRD resolved the tap affordance as a **toggle** (FR-9: tapping an already-checked-in Habit *deletes* the Completion; UJ-3; addendum UI notes), while keeping idempotency as an **API-level** guarantee (FR-8: a duplicate *Check-in request* is a no-op). Consequently SM-2's "check in again → still 1", if performed manually through the UI as the concept's "manual smoke" implies, would execute an Undo and show At Risk/Not Started — not "still 1". The tension originates in the concept itself, but the PRD carried both halves without flagging or resolving the collision. Fix: state in SM-2 that the second check-in is exercised at the API level (or via a re-tap pair), or add a note distinguishing UI toggle from API idempotency.

### G-2 (LOW) — Unarchive is a scope addition beyond the concept's CRUD list

Concept fence: "create, rename, archive". PRD adds FR-4 Unarchive (plus lossless round-trip consequences and test matrix #12). Reasonable and small, but it is net-new scope inside a stakeholder-fenced list and should be acknowledged as a PRD-stage decision (the PRD flags other decisions, e.g. best-streak, but not this one).

### G-3 (LOW) — Story 1.1 scaffold and unit-test enumerations compressed out

Concept enumerates the minimal scaffold ("Vite app, Express API, SQLite schema, test setup") and the required unit-test cases ("timezone, missed-day, idempotency"). PRD §6.1 says only "minimal project scaffold" and "fully unit-tested". Downstream `bmad-create-epics-and-stories` reads the PRD, not the concept; the scaffold checklist could be dropped in Story 1.1. Mitigation: one line in §6.1 restoring the four scaffold components.

### G-4 (LOW) — FR-17 omits the Current Streak length for Not Started

The concept's rule implies a never-completed habit's current streak value is 0; FR-17 specifies only the state and the dash presentation, leaving `length` for Not Started undefined in the requirements (the addendum signature returns `{state, length}` for all states). One sentence in FR-17 ("with length 0, presented as a grey dash") closes it.

### No high-severity gaps

Every fence item, all five required streak behaviors, all four mandated edge cases, all five fixed technical constraints, the Story 1.1 vertical-slice mandate, and both success criteria are present in the PRD/addendum. No contradictions of fixed constraints were found.
