---
title: "Product Brief: Personal Habit Tracker (bmad-habit-demo)"
status: draft
created: 2026-07-05
updated: 2026-07-05
---

# Product Brief: Personal Habit Tracker

## Executive Summary

A small, local-first web app for one person: define habits ("morning run", "read 20 minutes"), check them off each day, and watch streaks grow. No accounts, no social features, no cloud — a single user, a single device, a single SQLite file.

The flagship is not that it *has* streaks — every habit app has streaks. It is that the streak is **correct**: day boundaries computed in the user's own timezone, an honest missed-day reset, and same-day completions that count exactly once. Popular products get this wrong at exactly the moments that matter — near midnight, on a DST shift, after a flight east — and a streak the user cannot trust stops motivating. The design principle that guarantees correctness: the streak is never stored or incremented; it is recomputed on every read by one pure function. **Recompute, don't adjust.**

## The Problem

A daily habit lives or dies on follow-through, and follow-through decays when the intention stays abstract. A streak converts "I want to run daily" into a concrete score with something at stake today — loss aversion doing gentle, useful work.

But that only works while the number is trustworthy. The real-world failure mode of streak features is the midnight/timezone boundary: a completion logged near midnight credited to the wrong day, travel that silently rewrites history, a DST transition that breaks consecutive-day math. One wrongly broken streak and the user stops believing the tracker — and then stops using it. Mainstream trackers also bundle social pressure and notification nagging that this user does not want. [ASSUMPTION] The stakes are those of a personal tool and a BMAD-pipeline demonstration, not a commercial launch; the problem framing is engineering honesty, not market gap.

## The Solution

The entire MVP UI is one list. Each row: emoji + habit name + current streak + streak state. Tap a habit to check in for today — the streak updates in the same interaction. Tap again to undo (today only, instant, no confirmation). "Is my streak alive?" is answered within one second of opening the app.

Four streak states, each legible by icon + color + text (never color alone):

- **Not started** — no history yet; a grey dash, no zero-shaming.
- **Active** — done today; the count is the run ending today.
- **At risk** — done yesterday, not yet today; the count is the run ending yesterday, labeled as such. This is the most-seen state and the one moment the UI can change today's behavior — its copy is encouraging, never alarming: "Check in to keep your 12-day streak."
- **Broken** — a missed day resets to 0, honestly and predictably. The broken state leads with the restart action, quietly; no guilt modals.

## What Makes This Different

No market moat is claimed — single-user, local-first, and deliberately small. The differentiator is **streak correctness as a first-class requirement**:

- **The streak is a pure derived value** — `f(completionDates, ianaTimezone, now) → {state, length}` — never stored, never incremented. Every edge case becomes a unit test of one function.
- **Completions are facts, not timestamps**: rows unique per (habit, local date), with the local date stamped at write time from the client-supplied timezone. Idempotency, undo, DST, and travel semantics all fall out of this data shape; history is never reinterpreted.
- **Time is an input, not ambient**: an injectable clock and an explicit IANA timezone parameter make the logic deterministic and the edge-case matrix (~20 unit tests) testable as plain data.

## Flagship Requirement: Streak Behavior

- Current streak = number of consecutive local dates ending **today or yesterday** on which the habit was completed. The "or yesterday" clause is what creates the at-risk state.
- Checking in today extends the displayed streak immediately, in the same interaction.
- Missed yesterday and not yet today → streak is 0 (broken). Done yesterday but not yet today → at risk, counting the run ending yesterday.
- Day boundaries are computed in the user's IANA timezone — an explicit parameter of the computation, never the server's local time. The client auto-detects and sends it per request; no settings screen.
- Completing a habit twice on the same day counts once (enforced at the database layer, not by application politeness).
- Edge cases that are requirements, not nice-to-haves: client near midnight, DST spring-forward and fall-back, travel across zones, leap day, year boundary, undo after midnight, invalid timezone (rejected cleanly, never a server error), future-dated check-ins (rejected).

The full state machine, data model, API shape, edge-case inventory with resolutions, UI vocabulary, and motivation stance are in the addendum.

## Who This Serves

One person building daily habits, opening the app about once a day — usually in the evening, when "at risk" is what they see and today's check-in is the decision at hand. Streaks stay private by design; the metric *is* the behavior, so there is no incentive to game it. Secondary consumers: the downstream BMAD workflows (PRD, architecture, epics/stories) that build from this brief.

## Scope

**In (MVP fence):**
1. Habit CRUD — create, rename, archive (name + optional emoji). Archive is reversible and preserves completion history; no warning modal.
2. Daily check-in — today's list; tap to mark done, tap to undo (today only).
3. Streaks (flagship) — current streak per habit with the four states above.

**Out (future work, not planned):** reminders/notifications, weekly stats, charts and heatmaps, sharing or any social features, multi-user, auth, mobile app. Also deferred: best-streak display ([ASSUMPTION] the phase-1 brainstorm leaned yes because it humanizes the broken state, but it sits outside the concept pack's MVP fence, which this brief keeps — revisit at PRD), grace/freeze days, weekly-cadence habits, perfect-day streaks, milestones, CSV export. The completions-by-date data model absorbs all of these without migration — that is a deliberate architecture bet, not scope creep.

**Rejected, not deferred:** backfilling forgotten days. No backfill keeps streak semantics simple and honest.

**Accepted risk:** the client's clock and timezone are trusted (single-user, local-first). Tampering is possible and tolerated.

## Technical Constraints (fixed)

React + Vite frontend with Vitest; Node.js + Express JSON API; SQLite via better-sqlite3 (one local file); npm-workspaces monorepo (`api/` + `web/`). Streak logic lives in one pure domain module on the server with an injectable clock and explicit timezone parameter — no direct `new Date()` in domain code; the client renders states but never re-derives them.

## Success Criteria

- `npm test` green, including the streak edge-case matrix (each state × transition plus timezone, DST, leap-day, and year-boundary cases — roughly 20 unit tests).
- Manual smoke: create a habit → mark done today → current streak = 1; mark again → still 1.
- Story 1.1 is an end-to-end vertical slice of streaks, including the minimal scaffold: check in via the API, see the correct streak, domain logic fully unit-tested.
- Streak state is legible at a glance via icon + color + text (accessibility requirement, not polish).

## Vision

If this outgrows the demo: weekly habits and grace days are the two most likely asks, and the date-set model plus pure streak function absorb both without migration. All date handling stays isolated in one module so a future Temporal-API swap touches one file, and the clean JSON streak endpoint lets any client — even an e-ink display — consume it. What does not change: private by design, honest rules, *recompute, don't adjust*.
