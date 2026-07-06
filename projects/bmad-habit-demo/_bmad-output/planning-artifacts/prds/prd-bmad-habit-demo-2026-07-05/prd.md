---
title: "PRD: Personal Habit Tracker (bmad-habit-demo)"
status: final
created: 2026-07-05
updated: 2026-07-05
---

# PRD: Personal Habit Tracker

## 0. Document Purpose

This PRD is written for the downstream BMAD workflows — UX design (`bmad-ux`), architecture (`bmad-architecture`), and epic/story creation (`bmad-create-epics-and-stories`) — and for the stakeholder reviewing scope. It builds on the product brief and its addendum (`_bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/`) and the concept pack (`demo-run/inputs/concept.md`); it does not duplicate them. Functional requirements are written in **EARS notation** (Easy Approach to Requirements Syntax) per stakeholder mandate; each FR is tagged with its EARS pattern — ubiquitous, event-driven, state-driven, optional-feature, or unwanted-behavior/complex. Vocabulary is anchored in §3 Glossary and used verbatim throughout. Technical depth that belongs downstream (data model, API shape, test matrix, UI vocabulary) lives in `addendum.md` alongside this document.

## 1. Vision

A small, local-first web app for one person: define Habits ("morning run", "read 20 minutes"), check them off each day, and watch streaks grow. No accounts, no social features, no cloud — a single user, a single device, a single local database file.

The flagship is not that the app *has* streaks — every habit app has streaks. It is that the streak is **correct**: day boundaries computed in the user's own timezone, an honest missed-day reset, and same-day completions that count exactly once. Popular products get this wrong at exactly the moments that matter — near midnight, on a DST shift, after a flight east — and a streak the user cannot trust stops motivating. One wrongly broken streak and the user stops believing the tracker, and then stops using it.

The design principle that guarantees correctness: the Current Streak is never stored or incremented; it is recomputed on every read by one pure function of the Completion history, the IANA Timezone, and the Reference Time. **Recompute, don't adjust.**

Three invariants outlive the MVP and every deferred feature: **private by design, honest rules, recompute-don't-adjust.** Downstream architecture protects these; everything else can change.

## 2. Target User

### 2.1 Jobs To Be Done

- **Functional:** convert "I want to do X daily" into a concrete daily score with something at stake today — loss aversion doing gentle, useful work — so follow-through survives the decay of abstract intention.
- **Emotional:** trust the number — a streak that never lies about a day boundary, so loss aversion works *for* the user instead of souring into resentment at a broken tracker.
- **Identity:** accumulate evidence of "I am a person who runs daily" — which is why honesty of the metric matters more than leniency.
- **Contextual:** answer "is my streak alive?" within one second of opening the app, typically once a day in the evening.
- **Builder's job:** serve as the input artifact for the downstream BMAD pipeline (UX, architecture, epics/stories), demonstrating requirements rigor on a deliberately small product.

### 2.2 Non-Users (v1)

- Teams, families, accountability partners — no multi-user, no sharing.
- Anyone wanting reminders or push motivation — the app never initiates contact.
- Mobile-app users — v1 is a local web app.

### 2.3 Key User Journeys

*Kept light per stakes (personal tool). FRs reference journeys inline.*

- **UJ-1. Noa keeps the streak alive at 9pm.** Noa opens the app in the evening — the one moment the UI can change today's behavior. Her "morning run" row shows an amber hollow flame: At Risk, "Check in to keep your 12-day streak." She taps the row; in the same interaction the flame turns solid and reads 13. She closes the app. Total time: under five seconds. **Edge case:** it's 23:59:58 — her tap lands server-side after midnight. The day credited is the day she tapped in *her* timezone, not the server's; the streak still reads 13.
- **UJ-2. Noa starts a new habit.** From the Daily List, Noa adds "read 20 minutes" with a 📖 emoji. The new row appears with a grey dash — Not Started, no zero-shaming. Tomorrow it will either become her first Check-in or stay a quiet dash.
- **UJ-3. Noa undoes a mis-tap.** Noa taps the wrong Habit, notices the row dim and the checkmark appear, and taps it again. The Completion for today is removed instantly — no confirmation dialog — and the row returns to its prior state. Undoing today never damages the run that ended yesterday.

## 3. Glossary

*Downstream workflows must use these terms exactly; introducing a synonym anywhere in the PRD or its descendants is a discipline violation.*

- **Habit** — a user-defined recurring daily intention with a required name and optional Emoji. A Habit is either active or Archived. One user owns all Habits (single-user system).
- **Emoji** — an optional single pictorial character attached to a Habit, displayed before its name.
- **Daily List** — the single MVP screen: every non-Archived Habit as one row (Emoji where present + name + Current Streak + Streak State).
- **Check-in** — the user action of marking a Habit done for today. A successful Check-in records exactly one Completion.
- **Completion** — the stored fact that a Habit was done on a specific Local Date. Unique per (Habit, Local Date). Completions are facts, not timestamps; once written, a Completion's Local Date is never reinterpreted.
- **Undo** — the user action of removing a Completion recorded today. Only today's Completion is undoable from the UI.
- **Local Date** — a calendar date (`YYYY-MM-DD`) computed in the IANA Timezone supplied by the client at the moment of the operation.
- **IANA Timezone** — a timezone identifier from the IANA database (e.g. `Asia/Jerusalem`), supplied by the client as an explicit parameter on every request. Never defaulted from server locale.
- **Reference Time** — the "now" input to the streak computation. An explicit, injectable parameter — never read ambiently inside domain logic.
- **Current Streak** — the number of consecutive Local Dates, ending today or yesterday, on which the Habit was completed. A derived value: recomputed on every read, never stored.
- **Streak State** — one of exactly four values derived together with the Current Streak: **Not Started**, **Active**, **At Risk**, **Broken** (definitions in FR-14 through FR-17).
- **Archive / Archived** — reversibly hiding a Habit from the Daily List while preserving all its Completions. Unarchiving restores the Habit and its recomputed Current Streak.
- **Backfill** — recording a Completion for a past Local Date. Rejected by design (see §5 Non-Goals); defined here only so the exclusion is unambiguous.

## 4. Features

### 4.1 Habit Management

**Description:** The user creates, renames, archives, and unarchives Habits; the Daily List presents them. There is no hard delete in MVP (deferred — see §6.2): Archive is the removal affordance, it is reversible, and it never destroys Completion history, which is why it needs no warning modal. Unarchive is the concrete affordance of the brief's reversible-archive mandate. Realizes UJ-2.

**Functional Requirements:**

#### FR-1: Create Habit *(EARS: event-driven)*

When the user submits a new Habit with a name, the system shall create the Habit and add it to the Daily List in the Not Started state.

**Consequences (testable):**
- A Habit cannot be created with an empty or whitespace-only name; the attempt is rejected as a validation error.
- The Emoji field is optional at creation. [ASSUMPTION: Emoji is entered as a free-text optional field; no emoji-picker UI is required for MVP.]
- [ASSUMPTION: duplicate Habit names are allowed (no uniqueness constraint — a personal list tolerates them); a practical maximum name length is enforced as a validation error, exact limit owned by architecture.]
- A newly created Habit shows the Not Started presentation (grey dash), never a zero.

#### FR-2: Rename Habit *(EARS: event-driven)*

When the user renames a Habit, the system shall update the Habit's name (and Emoji, if changed) without altering its Completions, Current Streak, or Streak State.

**Consequences (testable):**
- After a rename, the Current Streak and Streak State are byte-identical to the values before the rename given the same Reference Time.
- The same name-validation rule as FR-1 applies.

#### FR-3: Archive Habit *(EARS: event-driven)*

When the user archives a Habit, the system shall remove it from the Daily List while preserving every Completion belonging to it.

**Consequences (testable):**
- Archiving requires no confirmation dialog (it is reversible and non-destructive).
- Archiving a Habit mid-streak does not delete or alter any Completion row.
- An Archived Habit does not appear on the Daily List and is excluded from any streak display.

#### FR-4: Unarchive Habit *(EARS: event-driven)*

When the user unarchives an Archived Habit, the system shall restore it to the Daily List with its Current Streak and Streak State recomputed from its preserved Completions.

**Consequences (testable):**
- Archive → unarchive on the same Local Date is a lossless round trip: the restored row shows the same Current Streak the Habit would have shown had it never been Archived.
- If days elapsed while Archived, the restored state reflects them honestly (e.g. a run that ended two days ago recomputes as Broken).

#### FR-5: Emoji display *(EARS: optional-feature)*

Where a Habit has an Emoji, the system shall display the Emoji before the Habit's name in its Daily List row.

**Consequences (testable):**
- A Habit without an Emoji renders name-only, with no placeholder glyph.

#### FR-6: Daily List *(EARS: ubiquitous)*

The system shall present all non-Archived Habits as a single Daily List, each row showing the Emoji (where present), name, Current Streak length, and Streak State.

**Consequences (testable):**
- The Daily List is the only screen in MVP; no detail screens exist.
- Row order is stable across renders and interactions — checking in never reshuffles the list under the user's finger. [ASSUMPTION: creation order for MVP; final ordering is a UX decision — see Open Question 3.]
- A Habit checked in today is unmistakable at a glance (checkmark + dimmed row).
- The row layout accommodates a 4-digit Current Streak without breaking.
- When no Habits exist, the empty state teaches the mechanic in one sentence (microcopy in addendum).

### 4.2 Daily Check-in and Undo

**Description:** Tapping a Habit row toggles today's Completion. Check-in and Undo are the only write operations on Completions; both are instant, single-tap, and modal-free — the tap itself is part of the reward loop. Same-day idempotency is a *guarantee of the system*, not UI politeness: no sequence of duplicate Check-ins can ever record more than one Completion for the same (Habit, Local Date). Realizes UJ-1, UJ-3.

**Functional Requirements:**

#### FR-7: Check-in *(EARS: event-driven)*

When the user checks in a Habit that has no Completion for today, the system shall record a Completion for today's Local Date and shall return the updated Current Streak and Streak State in the same interaction, with no page refresh.

**Consequences (testable):**
- The response to a Check-in carries the recomputed `{state, length}` — the client renders it and never re-derives it.
- The Check-in request carries the client-computed target Local Date together with the IANA Timezone (the wire format's two fields); the server records that date, subject to FR-10's validation window. This is the mechanism behind the near-midnight guarantee: a tap at 23:59:58 client-time that reaches the server after midnight is credited to the date the user experienced, because the request carries it explicitly (see FR-13).

#### FR-8: Same-day idempotency *(EARS: ubiquitous + unwanted-behavior)*

The system shall record at most one Completion per Habit per Local Date. If a Check-in arrives for a (Habit, Local Date) that already has a Completion, then the system shall treat it as a no-op and return the unchanged Current Streak as a success.

**Consequences (testable):**
- Two Check-in requests for the same (Habit, Local Date) — a double-tap race, a network retry, or an API replay — leave the Current Streak length unchanged (smoke: create → check in → streak 1 → duplicate Check-in request → still 1). Note the duplicate is a repeated *Check-in request*, not a second UI tap — in the UI, tapping a checked Habit is Undo (FR-9).
- Uniqueness is enforced at the storage layer, so concurrent duplicates still yield exactly one Completion and no error surfaced to the user.

#### FR-9: Undo *(EARS: event-driven)*

When the user taps a Habit already checked in today, the system shall delete the Completion identified by the explicit Local Date carried in the request and shall return the recomputed Current Streak and Streak State in the same interaction, with no confirmation dialog.

**Consequences (testable):**
- Undo targets the Completion's Local Date explicitly — the system never re-derives "today" at deletion time. An Undo formed before midnight and processed after midnight removes the pre-midnight date's Completion, not the new day's.
- After Undo, the Streak State falls back to whatever the remaining Completions imply: At Risk if yesterday was completed, else Broken or Not Started. Undoing today can never damage the run ending yesterday.
- A repeat tap after Undo re-records the Completion (toggle behavior).
- The UI offers Undo only on a Habit checked in today; past Completions are not editable from the UI.

#### FR-10: Check-in date validation window *(EARS: unwanted-behavior)*

If a Check-in is received whose target Local Date is after today in the supplied IANA Timezone, then the system shall reject it as a validation error. If a Check-in is received whose target Local Date is before yesterday in the supplied IANA Timezone (a Backfill), then the system shall reject it as a validation error.

The accepted window is exactly two dates — today and yesterday — where "today" is evaluated from the server's Reference Time in the request's IANA Timezone. Yesterday is accepted solely so the near-midnight race (FR-7: tapped before midnight, processed after) credits the day the user experienced; the UI never offers a yesterday Check-in.

**Consequences (testable):**
- Future-dated Check-in → HTTP 400-class response; no Completion is written.
- Target date two or more days in the past → HTTP 400-class response; no Completion is written. Backfilling forgotten days is rejected, not deferred (§5).
- Target date equal to yesterday → accepted (race window). A deliberately crafted yesterday-dated request is indistinguishable from the race and is tolerated under the trusted-client accepted risk (§11) — the same trust already extended to the client's clock.
- "Today" and "yesterday" for this validation are evaluated in the request's own IANA Timezone, never the server's locale.

### 4.3 Streaks *(flagship)*

**Description:** For each Habit the system derives `{Streak State, Current Streak length}` from three inputs — the Habit's Completion Local Dates, the request's IANA Timezone, and the Reference Time. The value is recomputed on every read and on every write response; nothing is ever stored or incremented ("recompute, don't adjust"), which makes cache-invalidation and drift bugs structurally impossible. The four Streak States and the transitions between them are exhaustive: evaluation order is Active (today completed) → At Risk (else yesterday completed) → Broken (else any history) → Not Started (else). At Risk is the most-seen state and the product's one behavior-changing moment — its copy is encouraging, never alarming. Realizes UJ-1.

**Functional Requirements:**

#### FR-11: Pure recomputation on every read *(EARS: ubiquitous)*

The system shall compute the Current Streak and Streak State on every read and every write response as a pure function of exactly three inputs — the Habit's Completion Local Dates, the supplied IANA Timezone, and the Reference Time — and the system shall never store, cache, or increment a streak value.

**Consequences (testable):**
- Given identical inputs, the computation returns identical `{state, length}` — deterministic, no ambient clock or locale reads inside the domain logic.
- The domain function returns `{state, length}` together; no consumer derives state from a bare number.
- No scheduled job, timer, or cache-invalidation mechanism exists anywhere in the system for streaks (schedulerless by design).

#### FR-12: Day boundaries in the user's IANA Timezone *(EARS: ubiquitous)*

The system shall compute all day boundaries, "today", and "yesterday" in the IANA Timezone supplied as an explicit parameter on each request, and shall never use the server's local time or locale for any date decision.

**Consequences (testable):**
- The same instant in time yields different Local Dates for `Pacific/Auckland` and `America/Los_Angeles` requests, and each is honored.
- "Yesterday" is calendar-day subtraction in the supplied timezone — never `Reference Time − 86,400 seconds`.

#### FR-13: Write-time date stamping *(EARS: event-driven)*

When a Completion is recorded, the system shall stamp it with the client-computed Local Date carried in the request (validated per FR-10 against the request's IANA Timezone), and the system shall never reinterpret a stored Completion's Local Date when a later request supplies a different timezone.

**Consequences (testable):**
- A day counts in the timezone the user completed it in: completing in New York then reading from Tokyo does not rewrite history or lose the day.
- Stored Completions carry `YYYY-MM-DD` only; no timestamp is stored and no retroactive conversion path exists.

#### FR-14: Active state *(EARS: state-driven)*

While a Habit has a Completion for today's Local Date, the system shall report Streak State Active with length equal to the number of consecutive Local Dates ending today on which the Habit was completed.

**Consequences (testable):**
- Completed today only → Active, length 1.
- Completed each of the last 12 days including today → Active, length 12.

#### FR-15: At Risk state *(EARS: state-driven)*

While a Habit has a Completion for yesterday's Local Date but none for today's, the system shall report Streak State At Risk with length equal to the number of consecutive Local Dates ending yesterday on which the Habit was completed, and the UI shall label the count as the run ending yesterday.

**Consequences (testable):**
- The At Risk length is the *same number* the Habit showed while Active yesterday — only the glyph and copy change, the count never silently includes today.
- The At Risk copy tone is encouraging, never alarming (e.g. "Check in to keep your 12-day streak") — final wording owned by UX, Open Question 2.
- Checking in from At Risk with run n yields Active n+1 (see FR-18).

#### FR-16: Broken state and missed-day reset *(EARS: state-driven + unwanted-behavior)*

While a Habit has at least one Completion but none for today's or yesterday's Local Date, the system shall report Streak State Broken with length 0. If a day is missed, then the system shall never repair, adjust, or partially credit the streak — the only exit from Broken is a fresh Check-in starting a new run at 1.

**Consequences (testable):**
- Completed until two days ago, nothing since → Broken, length 0.
- No grace days, freezes, or repair paths exist in MVP.
- The Broken presentation leads with the restart action; the zero is secondary — no guilt modal, no alarm styling (tone owned by UX, Open Question 2).
- The break rule — one missed day resets the streak to 0 — is discoverable in UI copy: the Broken state's copy says why the streak ended, so the rule never has to be learned by surprise.

#### FR-17: Not Started state *(EARS: state-driven)*

While a Habit has no Completions at all, the system shall report Streak State Not Started with length 0, and the UI shall render a grey dash rather than a zero.

**Consequences (testable):**
- A never-completed Habit is Not Started, not Broken — the domain value is `{Not Started, 0}`, the presentation is a dash, never a zero (no zero-shaming).

#### FR-18: Immediate streak update on Check-in *(EARS: complex — state + event)*

While a Habit is At Risk with run length n, when the user checks it in, the system shall display Streak State Active with length n+1 in the same interaction; while a Habit is Not Started or Broken, when the user checks it in, the system shall display Streak State Active with length 1 in the same interaction.

**Consequences (testable):**
- The +1 (or the fresh 1) lands without a refresh — the write response carries the recomputed value (FR-7).

#### FR-19: Midnight transitions materialize on read *(EARS: complex — state + event)*

While a Habit is Active, when the Local Date advances past midnight in the user's IANA Timezone without a new Check-in, the system shall report At Risk on the next read; while a Habit is At Risk, when a further Local Date passes without a Check-in, the system shall report Broken on the next read.

**Consequences (testable):**
- Transitions require no scheduler: they are a consequence of FR-11's recompute-on-read with a later Reference Time.
- Active at 23:59, read again at 00:01 with no new Completion → At Risk with the same length.

#### FR-20: Recompute on regained visibility *(EARS: event-driven)*

When the app window regains visibility or focus, the system shall re-fetch and re-render the Daily List so streak displays reflect the current Local Date.

**Consequences (testable):**
- An app left open across midnight does not keep showing a stale Active state after the user returns to the tab (`visibilitychange` recompute).

#### FR-21: Calendar-day continuity across DST, leap days, and year boundaries *(EARS: ubiquitous)*

The system shall treat consecutive calendar Local Dates as consecutive for streak purposes regardless of DST transitions (23- or 25-hour days), leap days, and year boundaries.

**Consequences (testable):**
- Completions at 23:59 and 00:01 the next day are legitimately two consecutive days (calendar days, not 24-hour windows).
- Feb 28 → Feb 29 → Mar 1 (leap year) and Dec 31 → Jan 1 are consecutive.
- The spring-forward 23-hour day and fall-back 25-hour day each count as exactly one Local Date, and runs spanning them remain unbroken.

#### FR-22: Invalid timezone rejection *(EARS: unwanted-behavior)*

If a request supplies a string that is not a valid canonical IANA Timezone identifier — including deprecated alias names (e.g. `US/Pacific`) — then the system shall reject the request as a validation error, and no endpoint shall ever return a server error (5xx) for any timezone input.

**Consequences (testable):**
- `Not/AZone` → HTTP 400-class response with an actionable message; no 500 under any timezone input.
- Deprecated aliases are rejected alongside garbage strings — the client auto-detects via `Intl`, which yields canonical names, so an alias only ever arrives from a hand-crafted request; behavior is pinned by a unit test either way.

#### FR-23: Streak State legibility *(EARS: ubiquitous)*

The system shall communicate each Streak State through all three channels — icon shape, color, and text label — and shall never rely on color alone.

**Consequences (testable):**
- Each of the four states has a distinct icon + color + label triple (visual vocabulary in addendum); with color removed (grayscale), the four states remain distinguishable.

**Feature-specific NFRs:**
- The answer to "is my streak alive?" is legible within one second of opening the app (see NFR-1).
- At Risk is designed first, not as a variant of Active — it is the most-seen state.

**Notes:** Timezone auto-detection is client-side (`Intl` resolved timezone) with no settings screen; the client sends it on every request. [ASSUMPTION: no manual timezone override UI in MVP — the detected zone is always used.]

## 5. Non-Goals (Explicit)

- **No market positioning** — no moat is claimed; single-user, local-first, and deliberately small is the product, not a beachhead.
- **No accounts, no auth, no multi-user** — one person, one device, one local database file.
- **No social features** — streaks stay private by design; the metric *is* the behavior, so there is no incentive to game it.
- **No notifications or reminders** — the app never initiates contact; motivation comes from the visible number, not from nagging.
- **No cloud sync, no hosted backend** — local-first is a product decision, not a milestone.
- **No manufactured anxiety** — no guilt modals, no red alarms, no variable rewards. Fixed, predictable rules are the ethical stance; At Risk reads as reassurance.
- **No Backfill — rejected, not deferred.** Support for recording a Completion for a past Local Date will not be added later; its absence keeps streak semantics simple and honest.
- **No streak leniency** — no grace days, freezes, or repair paths in MVP (deferred items listed in §6.2; Backfill alone is rejected permanently).
- **No client-side streak derivation** — the client renders `{state, length}` from the API and never recomputes it.

## 6. MVP Scope

### 6.1 In Scope

1. **Habit Management** — create, rename, archive, unarchive (name + optional Emoji). FR-1 – FR-6.
2. **Daily Check-in and Undo** — today's Daily List; tap to check in, tap again to undo (today only). FR-7 – FR-10.
3. **Streaks (flagship)** — Current Streak per Habit with the four Streak States, timezone-correct day boundaries, missed-day reset, same-day idempotency. FR-11 – FR-23.

**Story-shaping constraint (stakeholder-fixed):** Story 1.1 must be an end-to-end vertical slice of Streaks including the minimal project scaffold — Vite app, Express API, SQLite schema, and test setup — such that a Habit can be checked in via the API and the correct Current Streak read back, with the streak domain logic fully unit-tested (timezone, missed-day, and idempotency cases at minimum; full matrix in addendum). Subsequent stories build out Habit Management, the Check-in UI, and the At Risk presentation.

### 6.2 Out of Scope for MVP

*Deferred (future work, not planned). The completions-by-date data model absorbs every deferred item below without migration — a deliberate architecture bet.*

- **Best-streak display** — stakeholder decision at PRD stage: stays out; the MVP scope fence wins over the phase-1 brainstorm's lean-yes. [NOTE FOR PM: top revisit candidate — one aggregation over already-fetched data, and it humanizes the Broken state ("best was 30").]
- **Grace tokens / streak freezes** — if leniency ever ships, frozen days must be visibly marked in the data.
- **Weekly-cadence habits (e.g. 3×/week)** — keep the streak function signature from hard-coding daily-ness beyond repair.
- **Global perfect-day streak**; **badges, confetti**; **calendar heatmap**; **bounded challenge modes**.
- **Milestone bolding (7/30/100)** and the **7-day dot strip** — tagged *stretch*: in only if trivially cheap once MVP is done, else future work.
- **Hard delete of a Habit** — deferred, not rejected: Archive is the MVP removal affordance; destructive delete (with Completion history) is a v2 decision.
- **CSV export** — the Completions table already doubles as a clean export; zero model change when wanted.
- **Reminders/notifications, weekly stats, charts, sharing, multi-user, auth, mobile app** — out per the concept pack's fence.

## 7. Success Metrics

*Personal-tool stakes: metrics are verification gates, not analytics.*

**Primary**
- **SM-1: Edge-case matrix green.** `npm test` passes, including the streak edge-case matrix (~20 unit tests: each Streak State × transition, plus timezone-boundary, DST spring/fall, leap-day, year-boundary, idempotency, undo-after-midnight, and invalid-timezone cases). Validates FR-8 – FR-22.
- **SM-2: Manual smoke.** Create a Habit → check in today → Current Streak = 1 → issue a duplicate Check-in → still 1. The duplicate is a repeated Check-in request (API-level), not a second UI tap — in the UI the second tap is Undo (FR-9). Validates FR-1, FR-7, FR-8, FR-18.

**Secondary**
- **SM-3: One-second legibility.** "Is my streak alive?" is answerable within one second of opening the app — Daily List renders with correct states, each legible by icon + color + text. Validates FR-6, FR-23, NFR-1, NFR-2.

**Counter-metrics (do not optimize)**
- **SM-C1: Engagement.** Opens per day, session length, and Check-in counts must never be optimized — no mechanic may be added to raise them (notifications, guilt copy, variable rewards). Counterbalances SM-3: legibility serves the user's one daily glance, not time-in-app.
- **SM-C2: Streak survival rate.** The share of streaks that survive must not be propped up with leniency (grace days, silent repairs). An honest Broken is a correct outcome, not a failure to prevent. Counterbalances SM-1's edge-case thoroughness being mistaken for "streaks should never break."

## 8. Cross-Cutting NFRs

- **NFR-1 Performance:** the Daily List with computed streaks renders within one second of app open on a local machine; streak recomputation on read adds no perceptible latency (pure function over a single-user dataset).
- **NFR-2 Accessibility:** Streak State is never encoded by color alone (icon shape + text label always present, per FR-23); row layout accommodates 4-digit streaks.
- **NFR-3 Privacy / local-first:** all data lives in a single local database file; no network calls beyond the local API; no telemetry, no accounts.
- **NFR-4 Robustness:** malformed input (invalid IANA Timezone, future-dated or Backfill Check-in) always yields a 400-class validation error with an actionable message — never a 5xx.
- **NFR-5 Determinism / testability:** streak domain logic is a pure function with an injectable clock (Reference Time) and explicit IANA Timezone parameter; no ambient `new Date()` in domain code; every edge case is expressible as plain-data unit tests.

## 9. Technical Constraints (stakeholder-fixed)

Fixed by the concept pack — downstream architecture must honor, not revisit: React + Vite frontend (Vitest for tests); Node.js + Express JSON API; SQLite via better-sqlite3 (single local file); npm-workspaces monorepo (`api/` + `web/`); exactly one canonical server-side streak implementation in one pure domain module. Data model and API shape details are in `addendum.md`.

## 10. Open Questions

1. **Undo API date bounds** — should the delete-Completion endpoint accept any Local Date (relying on the UI to only offer today), or reject dates other than today or the explicitly carried pre-midnight date? Owner: architecture (`bmad-architecture`). Revisit: when the API contract is designed. Non-blocking: FR-9/FR-10 fix the observable behavior either way.
2. **Final microcopy** — the addendum carries a proposed microcopy set ("Done today", "Check in to keep your 12-day streak", "Streak ended"); final wording and tone pass belongs to UX. Owner: `bmad-ux`. Non-blocking.
3. **Daily List row ordering** — MVP assumes stable creation order (FR-6); whether ordering should instead surface At Risk habits first (or offer manual reorder) is a UX decision. Owner: `bmad-ux`. Revisit: UX spec. Non-blocking.

## 11. Assumptions Index

- §0/§7 — Stakes are those of a personal tool and a BMAD-pipeline demonstration, not a commercial launch (carried from the brief).
- §2.3/UJ-1 — Usage pattern is roughly once daily, typically evening, where At Risk is the most-seen state (carried from the brief).
- FR-1 — Emoji is a free-text optional field; no emoji-picker UI in MVP.
- FR-1 — Duplicate Habit names allowed; practical max name length enforced, exact limit owned by architecture.
- FR-6 — Daily List rows in stable creation order for MVP (final ordering: Open Question 3).
- §4.3 Notes — No manual timezone override UI in MVP; the client-detected IANA Timezone is always used.
- Accepted risk (carried from the brief, not a requirement): the client's clock, timezone, and supplied Local Date are trusted; tampering — including a crafted yesterday-dated Check-in inside FR-10's race window — is possible and tolerated in a single-user local-first app.
- UI copy is English-only for MVP.
