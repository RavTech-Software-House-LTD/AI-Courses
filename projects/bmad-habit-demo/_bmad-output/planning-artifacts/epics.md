---
stepsCompleted: [1, 2, 3, 4]
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/addendum.md
  - _bmad-output/planning-artifacts/architecture/architecture-bmad-habit-demo-2026-07-05/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/ux-designs/ux-bmad-habit-demo-2026-07-05/EXPERIENCE.md
  - _bmad-output/planning-artifacts/ux-designs/ux-bmad-habit-demo-2026-07-05/DESIGN.md
---

# bmad-habit-demo - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for bmad-habit-demo, decomposing the requirements from the PRD, UX Design if it exists, and Architecture requirements into implementable stories.

## Requirements Inventory

### Functional Requirements

FR-1: Create Habit — when the user submits a new Habit with a name, create it and add it to the Daily List in the Not Started state. Empty/whitespace-only names rejected as validation errors; Emoji optional free-text field; duplicate names allowed; practical max name length enforced (limit architecture-owned); new Habit shows grey dash, never a zero.

FR-2: Rename Habit — update the Habit's name (and Emoji, if changed) without altering its Completions, Current Streak, or Streak State. Same name validation as FR-1.

FR-3: Archive Habit — remove the Habit from the Daily List while preserving every Completion. No confirmation dialog; no Completion rows deleted or altered; Archived Habits excluded from Daily List and streak display.

FR-4: Unarchive Habit — restore an Archived Habit to the Daily List with Current Streak and Streak State recomputed from preserved Completions. Same-date round trip is lossless; elapsed days while Archived reflect honestly (e.g. recomputes as Broken).

FR-5: Emoji display — where a Habit has an Emoji, display it before the Habit's name in its Daily List row; a Habit without an Emoji renders name-only with no placeholder glyph.

FR-6: Daily List — present all non-Archived Habits as a single Daily List, each row showing Emoji (where present), name, Current Streak length, and Streak State. Only screen in MVP; stable creation-order row ordering (never reshuffles on interaction); checked-in-today rows unmistakable at a glance (checkmark + dimmed row); layout accommodates 4-digit streaks; empty state teaches the mechanic in one sentence.

FR-7: Check-in — when the user checks in a Habit with no Completion for today, record a Completion for today's Local Date and return the updated Current Streak and Streak State in the same interaction, no page refresh. Request carries client-computed target Local Date + IANA Timezone; response carries recomputed `{state, length}` which the client renders and never re-derives.

FR-8: Same-day idempotency — record at most one Completion per Habit per Local Date. A duplicate Check-in for an existing (Habit, Local Date) is a no-op returning the unchanged Current Streak as success. Uniqueness enforced at the storage layer; concurrent duplicates yield exactly one Completion, no user-visible error.

FR-9: Undo — when the user taps a Habit already checked in today, delete the Completion identified by the explicit Local Date carried in the request and return the recomputed Current Streak and Streak State in the same interaction, no confirmation dialog. Undo never re-derives "today" at deletion time (undo-after-midnight removes the pre-midnight date); state falls back to what remaining Completions imply; repeat tap re-records (toggle); UI offers Undo only on today's Check-in.

FR-10: Check-in date validation window — reject target Local Dates after today (future) or before yesterday (Backfill) in the supplied IANA Timezone as 400-class validation errors with no Completion written. Accepted window is exactly today and yesterday, evaluated from the server's Reference Time in the request's IANA Timezone; yesterday exists solely for the near-midnight race.

FR-11: Pure recomputation on every read — compute Current Streak and Streak State on every read and write response as a pure function of exactly three inputs (Completion Local Dates, IANA Timezone, Reference Time); never store, cache, or increment a streak. Deterministic; `{state, length}` returned together; no scheduler, timer, or cache-invalidation anywhere.

FR-12: Day boundaries in the user's IANA Timezone — compute all day boundaries, "today", and "yesterday" in the request-supplied IANA Timezone; never use server local time or locale. "Yesterday" is calendar-day subtraction, never Reference Time − 86,400 seconds.

FR-13: Write-time date stamping — stamp each Completion with the client-computed Local Date carried in the request (validated per FR-10); never reinterpret a stored Completion's Local Date when a later request supplies a different timezone. Stored Completions carry `YYYY-MM-DD` only; no timestamps.

FR-14: Active state — while a Habit has a Completion for today's Local Date, report Active with length = consecutive Local Dates ending today.

FR-15: At Risk state — while a Habit has a Completion for yesterday but none for today, report At Risk with length = the run ending yesterday, and the UI labels the count as the run ending yesterday. Same number as yesterday's Active — only glyph and copy change. Copy is encouraging, never alarming.

FR-16: Broken state and missed-day reset — while a Habit has at least one Completion but none for today or yesterday, report Broken with length 0. Never repair, adjust, or partially credit; only exit is a fresh Check-in starting at 1. No grace days/freezes/repair paths; Broken presentation leads with restart action; break rule discoverable in UI copy.

FR-17: Not Started state — while a Habit has no Completions, report Not Started with length 0; UI renders a grey dash, never a zero.

FR-18: Immediate streak update on Check-in — At Risk with run n + Check-in → Active n+1 in the same interaction; Not Started or Broken + Check-in → Active 1 in the same interaction. The write response carries the recomputed value; no refresh.

FR-19: Midnight transitions materialize on read — Active + date advance without Check-in → At Risk on next read; At Risk + further date passes → Broken on next read. No scheduler; consequence of recompute-on-read with a later Reference Time.

FR-20: Recompute on regained visibility — when the app window regains visibility or focus, re-fetch and re-render the Daily List so streak displays reflect the current Local Date (`visibilitychange` recompute).

FR-21: Calendar-day continuity — consecutive calendar Local Dates are consecutive for streaks regardless of DST transitions (23/25-hour days), leap days, and year boundaries. Calendar days, not 24-hour windows.

FR-22: Invalid timezone rejection — reject any string that is not a valid canonical IANA Timezone identifier (including deprecated aliases like `US/Pacific`) as a 400-class validation error with an actionable message; no endpoint ever returns 5xx for any timezone input.

FR-23: Streak State legibility — communicate each Streak State through all three channels (icon shape, color, text label); never color alone; the four states remain distinguishable in grayscale.

### NonFunctional Requirements

NFR-1: Performance — the Daily List with computed streaks renders within one second of app open on a local machine; streak recomputation on read adds no perceptible latency.

NFR-2: Accessibility — Streak State never encoded by color alone (icon shape + text label always present); row layout accommodates 4-digit streaks.

NFR-3: Privacy / local-first — all data in a single local database file; no network calls beyond the local API; no telemetry, no accounts.

NFR-4: Robustness — malformed input (invalid IANA Timezone, future-dated or Backfill Check-in) always yields a 400-class validation error with an actionable message, never a 5xx.

NFR-5: Determinism / testability — streak domain logic is a pure function with an injectable clock (Reference Time) and explicit IANA Timezone parameter; no ambient `new Date()` in domain code; every edge case expressible as plain-data unit tests.

### Additional Requirements

**From Architecture (ARCHITECTURE-SPINE.md, AD-1 – AD-17):**

- **No starter template — greenfield scaffold (impacts Epic 1 Story 1.1):** npm-workspaces monorepo with exactly `api/` and `web/`; React + Vite (Vitest) in `web/`; Node.js + Express JSON API in `api/`; SQLite via better-sqlite3, one local file. No component library, CSS framework, router, state-management, or data-fetching library in `web/` (AD-1). Root scripts: `dev`, `build`, `start`, `test`.
- Functional core / imperative shell: pure domain in `api/src/domain/` (`streak.ts`, `dates.ts`) imports nothing from any shell — no express, no better-sqlite3, no clock, no `process.env`; clock constructed once at composition root (`api/src/index.ts`) and passed as a value (AD-2).
- Exactly one canonical streak implementation: `computeStreak(completionDates: string[], timezone: string, now: Date) → { state, length }` in `api/src/domain/streak.ts`; `completionDates` strictly ascending and duplicate-free by contract (repository owns the guarantee); each HTTP request reads the injected clock exactly once at route entry (pinned by fake-clock test) (AD-3).
- Recompute, don't adjust: no streak column, no cache layer; every read and write response recomputes `{state, length}` and the pair always travels together (AD-4).
- Completions are immutable date facts: `(habit_id, local_date)` with `UNIQUE(habit_id, local_date)` + `INSERT OR IGNORE`; `ON DELETE CASCADE`; no timestamp columns (AD-5).
- Two-date write window for both completion writes: POST and DELETE checkins validate identically (today or yesterday in request tz, else 400 `DATE_OUT_OF_WINDOW`); in-window no-op writes succeed and return the recomputed HabitRow; `archived` flag never gates completion writes (AD-6; decides PRD Open Question 1).
- Timezone is an explicit, validated parameter on every `/api/habits*` request (query on GET/DELETE, body on POST/PATCH); validation = membership in `Intl.supportedValuesOf('timeZone')` (canonical only; aliases rejected); missing/invalid → 400 `INVALID_TIMEZONE` (AD-7).
- Wire contract: `HabitRow = { id, name, emoji, archived, completedToday, streak: { state, length } }`; `state` ∈ `'active' | 'at-risk' | 'broken' | 'not-started'`; `completedToday` is the local_date making the state active, else null; check-indicator and toggle branch render from `completedToday !== null`, never from `state`; Undo sends DELETE with exactly `completedToday`; every write returns the full updated HabitRow; `GET /api/habits` returns all habits including archived, ordered by id (AD-8).
- Error contract: envelope `{ error: { code, message } }` total over `/api/*` via one terminal error middleware; fixed code set (`INVALID_TIMEZONE`, `INVALID_DATE`, `DATE_OUT_OF_WINDOW`, `NAME_REQUIRED`, `NAME_TOO_LONG`, `EMOJI_TOO_LONG`, `HABIT_NOT_FOUND`, `INVALID_BODY`, `NOT_FOUND`, `INTERNAL`); fixed validation precedence (id grammar → timezone → date format → date window → habit existence) pinned by shared supertest run (AD-9).
- Schedulerless and pull-only: no cron, timer, cache invalidation, or push channel; client refetches on `visibilitychange`/focus; write-in-flight rows ignore taps as presentation hygiene only (AD-10).
- One date module, no date libraries: all server-side date/tz handling in `api/src/domain/dates.ts` via built-in `Intl.DateTimeFormat` with explicit `timeZone`; calendar arithmetic on Y-M-D values, never seconds; no luxon/date-fns/moment/dayjs in either workspace (AD-11).
- Single mutation path: route → validation → repository → domain recompute → HabitRow response; all SQL in `api/src/db/` as prepared statements (synchronous better-sqlite3); db module owns bootstrap (create data dir, idempotent DDL, `PRAGMA foreign_keys = ON`); every completion-dates query ends `ORDER BY local_date ASC` (pinned by test) (AD-12).
- TypeScript strict in both workspaces; wire-contract types declared once in `api/src/http/contract.ts`; `web/` imports them type-only via `@contract` path alias with `verbatimModuleSyntax` in both workspaces (AD-13).
- One origin, relative URLs: client calls relative `/api/*` only; dev = Vite proxy → Express :3001 (root `npm run dev` runs both); prod = one Express process serves `web/dist` + API; no CORS middleware; SQLite file at `<api pkg dir>/data/habits.db` (gitignored, `HABITS_DB_PATH` override); tests use `:memory:` (AD-14).
- Input limits and canonicalization: `name` trimmed, 1–100 UTF-16 code units (400 `NAME_REQUIRED` / `NAME_TOO_LONG`); duplicates allowed; `emoji` trimmed, ≤ 16 UTF-16 code units (400 `EMOJI_TOO_LONG`), empty/whitespace canonicalizes to SQL NULL (wire value null or non-empty string, never `""`); PATCH partial semantics (absent = unchanged; `emoji: null` clears; timezone-only PATCH = 200 no-op) (AD-15).
- The route table is the whole API — exactly five routes, every success 200 with JSON body (201/204 forbidden): GET `/api/habits?timezone=`; POST `/api/habits`; PATCH `/api/habits/:id`; POST `/api/habits/:id/checkins`; DELETE `/api/habits/:id/checkins/:date?timezone=` (AD-16).
- The client's one date computation: `todayLocalDate(timezone, now?)` in `web/src/api/` co-located with timezone detection; header date and check-in `date` field consume it; Undo sends `completedToday` verbatim; `toISOString()`/`getUTC*`/locale-defaulting APIs forbidden in `web/`; pinned by near-midnight non-UTC unit test (AD-17).
- Stack (re-confirm at scaffold): Node.js 24 (engines >= 24), TypeScript 6.0, React 19.2, Vite 8.0, Vitest 4.1, Express 5.2, better-sqlite3 12.6; supertest and @testing-library/react (+ @testing-library/dom sibling) pinned in Story 1.1.
- Testing conventions: domain = plain-data unit tests over pure functions (~20-case addendum matrix, fixed now/timezone); API = supertest against Express app factory with `:memory:` SQLite + injected fixed clock; web = @testing-library/react + jsdom; root `npm test` runs every workspace suite (SM-1).
- Consistency conventions: DB columns snake_case; JSON camelCase; states kebab-case; `INTEGER PRIMARY KEY AUTOINCREMENT` ids (creation order = id order); env vars only (`PORT`, `HABITS_DB_PATH`); errors to stderr only, no request logging; no auth; client state = one `useReducer` holding `HabitRow[]` in `App`, replaced from write responses; one fetch-client module (`web/src/api/`) is the only network code.

**From PRD addendum (Story 1.1 test plan):**

- Edge-case test matrix of ~20 unit tests for the streak domain: near-midnight race, DST spring-forward/fall-back, travel (write-time stamping), double-tap race, undo-after-midnight, leap day, year boundary, invalid/deprecated tz, future-dated, backfill rejection, archive/unarchive mid-streak, never-completed, open-across-midnight, sequential double check-in, At Risk + check-in, Broken/Not Started + check-in, Active→At Risk on read, At Risk→Broken on read, 23:59+00:01 consecutive days.

### UX Design Requirements

UX-DR1: Design tokens — implement DESIGN.md frontmatter as the CSS token set: warm-neutral palette (paper `#FAF9F7`, surface `#FFFFFF`, ink ramp, line, flame `#C2410C`, flame-tint `#FFF7ED`, amber `#B45309`, focus) with structurally no red token; typography roles (body 15px system stack, title 20/600, habit-name 16/500, state-line 13/400, count 18/600); 4-based spacing scale + gutter/list-gap; rounded sm/md/full; component token blocks. System font stack only (no webfonts — NFR-3); light mode only; tabular numerals on counts (`font-variant-numeric: tabular-nums`).

UX-DR2: header component — "Today" in title typography + current Local Date in the detected IANA Timezone beneath (state-line typography); re-renders after every refetch; no icons, no actions. The header is the trust affordance: the app states which day it believes it is.

UX-DR3: habit-row component — the whole row is one toggle button (tap = Check-in when not done, Undo when done; the "⋯" zone is the only exclusion); anatomy left-to-right: check-indicator · emoji (when present) + name with state line beneath · streak-display trailing · row-menu trigger; surface card with hairline border, radius md, min-height 56px; done-today rows switch to flame-tint background with name dimmed by token switch (ink → ink-muted), never opacity; renders only server-returned `{state, length}`; never reorders on interaction; write-in-flight row ignores further taps; trailing zone reserves 4-digit width.

UX-DR4: check-indicator — 24px circle inside habit-row; not done: 1.5px ink-faint outline, empty; done: filled flame with surface checkmark; purely presentational, mirrors "Completion exists for today" (renders from `completedToday !== null`); not a separate tap target.

UX-DR5: streak-display — trailing glyph + count cluster per the four-state table: Active = solid flame (flame color) + count; At Risk = hollow/outline flame (amber) + count; Broken = grey `0` (ink-faint), no flame; Not Started = grey `—` dash (ink-faint), no count; count in count typography, tabular; four silhouettes distinct in grayscale (FR-23).

UX-DR6: add-composer — collapsed: full-width ghost row "+ Add habit" (ink-muted); expands in place with focus landing in the name field; name field + optional emoji free-text field + "Add" button (ink background/surface foreground); Enter or "Add" submits, Esc collapses and clears; FR-1 validation failures render inline under the name field in amber ("Give your habit a name." / "That name is too long."), field keeps focus, nothing submits; on success: composer collapses, new Habit appends at list end as Not Started (grey dash).

UX-DR7: row-menu — 44px "⋯" trigger at row trailing edge, always visible (no hover dependence); opens a two-item popover (Rename, Archive) — the app's only floating element, one level deep, with the app's only shadow; Esc or outside-tap closes; Rename → row's name and Emoji become inline prefilled fields, Enter saves, Esc cancels, streak untouched (FR-2); Archive → row leaves the Daily List immediately, no confirmation (FR-3), archived-disclosure count increments.

UX-DR8: archived-disclosure — rendered only when ≥ 1 Archived Habit exists, at the bottom; collapsed summary "Archived (n)" (ink-muted), collapsed by default, remembers nothing across loads; expanded rows show emoji + name in ink-faint with an "Unarchive" text button and no streak display; Unarchive returns the Habit to its creation-order position with streak recomputed server-side, honestly reflecting elapsed days (FR-4).

UX-DR9: empty-state — the sentence "Add a habit, do it daily, and watch your streak grow." (body typography, ink-muted, centered) above the add-composer when no non-Archived Habits exist; also shown when all Habits are Archived (disclosure still visible below); no illustration, no onboarding tour.

UX-DR10: error-state — when the local API is unreachable, replaces the list (header stays): one plain sentence "Can't reach the local server." + Retry button re-running the initial fetch; no cached or offline writes.

UX-DR11: Microcopy registry — implement the EXPERIENCE.md registry strings verbatim as the single copy source: state.active "Done today"; state.at-risk "Check in to keep your {n}-day streak"; state.broken "Missed a day — tap to start a new streak"; state.not-started "Not started yet"; empty.list; composer.* (trigger, placeholders, submit, error.name, error.name-length); menu.rename/archive; archived.summary/action; error.server/retry; a11y.checked-in "Checked in — {n}-day streak." / a11y.undone "Check-in removed."; `{n}` interpolation with singular "1-day" handled. Client maps AD-9 error codes to this registry; unmappable errors (network, 5xx, unknown code) → error.server with Retry.

UX-DR12: Accessibility floor — WCAG 2.2 AA across the surface; each habit-row is a `button` with `aria-pressed` = done-today and accessible name "{emoji} {name}, {state line}"; streak changes announced via polite `aria-live` region (a11y.checked-in / a11y.undone); focus order = reading order = creation order; 2px focus ring offset 2px (focus token), never suppressed; touch targets rows ≥ 56px and "⋯" ≥ 44px; keyboard: Tab traverses rows → composer → disclosure, Enter/Space toggles focused row, "⋯" separately focusable, Esc closes menu/composer/rename; reduced motion: check-indicator fill and row-tint transitions become instant; every state legible in grayscale.

UX-DR13: Layout & responsive — one column at every viewport: max-width 40rem centered, gutter 20px (16px under 480px); no breakpoint layout changes, no hover-dependent affordances; rows separated by list-gap 8px; header spacing-6 above list; composer and disclosure spacing-5 below; flat elevation (hairline borders; shadow only on row-menu).

UX-DR14: Interaction and state patterns — cold load renders directly (no skeleton/spinner; failure → error-state); write fails: row stays pre-tap, error.server line above the list with Retry, never render a streak the server didn't return; regained visibility: silent in-place refetch, no spinner, no layout shift, no reorder; row ordering is stable creation order (resolves PRD OQ-3; new Habits append, Unarchive restores position). Banned outright: confirmation dialogs, success toasts, drag/swipe/long-press gestures, client-side streak math, optimistic streak rendering, timers/countdowns, red anywhere, notifications.

### FR Coverage Map

| FR | Epic | Planned story | Coverage |
|---|---|---|---|
| FR-1 Create Habit | Epic 1 | 1.2 | Create via POST /api/habits + add-composer UI; name validation, optional emoji |
| FR-2 Rename Habit | Epic 1 | 1.2 | PATCH partial semantics + inline rename via row-menu; streak untouched |
| FR-3 Archive Habit | Epic 1 | 1.2 | PATCH `archived: true`; row leaves Daily List, Completions preserved, no confirmation |
| FR-4 Unarchive Habit | Epic 1 | 1.2 | PATCH `archived: false` via archived-disclosure; streak recomputed honestly |
| FR-5 Emoji display | Epic 1 | 1.2 | Emoji before name when present; no placeholder otherwise |
| FR-6 Daily List | Epic 1 | 1.2 (list render, ordering, empty state) + 1.4 (checked-at-a-glance, 4-digit width) | Single-screen list, creation order, empty-state microcopy |
| FR-7 Check-in | Epic 1 | 1.1 (API) + 1.3 (UI tap) | POST checkins carrying client date + tz; response renders in same interaction |
| FR-8 Same-day idempotency | Epic 1 | 1.1 | UNIQUE(habit_id, local_date) + INSERT OR IGNORE; duplicate = no-op success |
| FR-9 Undo | Epic 1 | 1.1 (API) + 1.3 (UI toggle) | DELETE by explicit date; recomputed row response; no confirmation |
| FR-10 Date validation window | Epic 1 | 1.1 | Today-or-yesterday window in request tz; 400 DATE_OUT_OF_WINDOW otherwise |
| FR-11 Pure recomputation | Epic 1 | 1.1 | computeStreak pure function; no stored/cached streak anywhere |
| FR-12 Day boundaries in user tz | Epic 1 | 1.1 | dates.ts calendar arithmetic in explicit IANA tz; never server locale |
| FR-13 Write-time date stamping | Epic 1 | 1.1 | Completion stores request's YYYY-MM-DD; never reinterpreted |
| FR-14 Active state | Epic 1 | 1.1 (domain) + 1.4 (presentation) | Domain value + solid flame presentation |
| FR-15 At Risk state | Epic 1 | 1.1 (domain) + 1.4 (presentation) | Domain value + hollow amber flame, run-ending-yesterday copy |
| FR-16 Broken state | Epic 1 | 1.1 (domain) + 1.4 (presentation) | Length-0 reset + quiet grey 0, restart-leading copy |
| FR-17 Not Started state | Epic 1 | 1.1 (domain) + 1.4 (presentation) | Domain value + grey dash, never zero |
| FR-18 Immediate streak update | Epic 1 | 1.1 (write response) + 1.3 (render same interaction) | Write response carries recomputed {state, length} |
| FR-19 Midnight on read | Epic 1 | 1.1 | Recompute-on-read with later Reference Time; schedulerless |
| FR-20 Visibility refetch | Epic 1 | 1.3 | visibilitychange/focus refetch of Daily List |
| FR-21 Calendar-day continuity | Epic 1 | 1.1 | DST/leap/year-boundary unit tests on pure function |
| FR-22 Invalid timezone rejection | Epic 1 | 1.1 | Intl.supportedValuesOf membership; 400 INVALID_TIMEZONE; never 5xx |
| FR-23 Streak State legibility | Epic 1 | 1.4 | Icon shape + color + text label; grayscale-distinct |

NFR mapping: NFR-1 (1.2/1.4 — direct render, no spinners), NFR-2 (1.4 — legibility + 4-digit layout), NFR-3 (1.1 — scaffold: local-only, no telemetry), NFR-4 (1.1 — error contract, never 5xx), NFR-5 (1.1 — pure function, injected clock, plain-data tests).

UX-DR mapping: UX-DR1 tokens (1.2 baseline, 1.4 full state vocabulary); UX-DR2 header (1.2); UX-DR3 habit-row (1.2 structure, 1.3 toggle behavior, 1.4 done-state visuals); UX-DR4 check-indicator (1.3); UX-DR5 streak-display (1.4); UX-DR6 add-composer (1.2); UX-DR7 row-menu (1.2); UX-DR8 archived-disclosure (1.2); UX-DR9 empty-state (1.2); UX-DR10 error-state (1.3); UX-DR11 microcopy registry (1.2 partial, 1.4 complete); UX-DR12 accessibility (1.3 row semantics + live region, 1.4 full floor); UX-DR13 layout (1.2); UX-DR14 interaction/state patterns (1.3).

## Epic List

### Epic 1: Trustworthy Daily Habit Tracking (MVP)

A single local user can define daily Habits, check them off each day with a single tap (and undo mis-taps with a second tap), and watch a Current Streak they can trust — day boundaries computed in their own timezone, honest missed-day resets, and same-day completions that count exactly once — on a one-screen Daily List that answers "is my streak alive?" within one second.

**FRs covered:** FR-1 – FR-23 (all)
**NFRs addressed:** NFR-1 – NFR-5
**UX-DRs covered:** UX-DR1 – UX-DR14

**Structure rationale (deliberate single epic):** Architecture and UX are fully validated spines; there is no risk boundary between candidate epics that would justify a feedback loop. The entire MVP is one screen, five routes, and two tables — any second epic would repeatedly modify the same core files (`App.tsx`, `habit-row`, the Express routes, the repository), which the epic design principles direct to consolidate into one epic with ordered stories. Stakeholder mandate: keep the count honest, do not pad.

**Planned story sequence (stakeholder-fixed shape):**
1. **1.1 — Streak vertical slice + scaffold:** minimal monorepo scaffold (npm workspaces, Vite React app, Express API, SQLite schema, Vitest) + the complete streak core end-to-end via API, fully unit-tested.
2. **1.2 — Habit management on the Daily List:** create, rename, archive, unarchive with the list UI shell (header, rows, composer, menu, disclosure, empty state).
3. **1.3 — One-tap Check-in and Undo in the UI:** row toggle wired to the checkin endpoints, write-response rendering, error and visibility-refetch behavior.
4. **1.4 — Streak display states:** the four-state visual vocabulary (flame / hollow flame / 0 / dash), microcopy registry completion, and the accessibility floor.

## Epic 1: Trustworthy Daily Habit Tracking (MVP)

A single local user can define daily Habits, check them off each day with a single tap (and undo mis-taps with a second tap), and watch a Current Streak they can trust — day boundaries computed in their own timezone, honest missed-day resets, and same-day completions that count exactly once — on a one-screen Daily List that answers "is my streak alive?" within one second.

### Story 1.1: Streak Core Vertical Slice with Project Scaffold

As a habit tracker user,
I want to mark a habit done today via the API and read back a correct Current Streak,
So that the number every later screen displays is computed by one pure, fully unit-tested domain function from day one.

**Acceptance Criteria:**

*AC 1.1.1 — Monorepo scaffold (AD-1, AD-13, AD-14, Stack table)*
**Given** a fresh clone on Node.js 24
**When** `npm install` completes and the root scripts are invoked
**Then** the repo is an npm-workspaces monorepo with exactly `api/` and `web/`, and root `npm run dev` starts the Express API on port 3001 plus the Vite dev server with `/api` proxied to it, root `npm run build` + `npm start` serve `web/dist` and the API from one Express origin, and root `npm test` runs both workspaces' Vitest suites
**And** both workspaces compile under TypeScript strict mode with `verbatimModuleSyntax`, `web/` resolves the `@contract` path alias to `api/src/http/contract.ts` type-only, `web/` is a minimal React 19 SPA that boots (plain React + CSS — no component library, CSS framework, router, or data-fetching library), and supertest and @testing-library/react (+ @testing-library/dom) versions are pinned in `package.json`.

*AC 1.1.2 — SQLite schema and bootstrap (AD-5, AD-12, AD-14)*
**Given** the api process opens its database
**When** the db module initializes
**Then** it creates the data directory if absent, applies idempotent DDL for exactly two tables — habits (`INTEGER PRIMARY KEY AUTOINCREMENT`, name, emoji nullable, archived flag) and completions (`habit_id`, `local_date` `YYYY-MM-DD`, `UNIQUE(habit_id, local_date)`, `ON DELETE CASCADE`, no timestamp columns) — and sets `PRAGMA foreign_keys = ON`
**And** the file defaults to `<api package dir>/data/habits.db` (gitignored, `HABITS_DB_PATH` overrides), tests use `:memory:`, all SQL lives in `api/src/db/` as prepared statements, and the completion-dates query ends `ORDER BY local_date ASC` — pinned by a test that inserts dates out of order and reads them back sorted.

*AC 1.1.3 — Pure streak domain (FR-11, FR-12, FR-14–FR-17, AD-2, AD-3, AD-11)*
**Given** a strictly ascending duplicate-free array of `YYYY-MM-DD` strings, a canonical IANA timezone, and an explicit `now: Date`
**When** `computeStreak(completionDates, timezone, now)` in `api/src/domain/streak.ts` is called
**Then** it returns `{ state, length }` with state exactly one of `'active' | 'at-risk' | 'broken' | 'not-started'` evaluated in order Active (today completed) → At Risk (else yesterday completed) → Broken (else any history) → Not Started, and length = the consecutive run ending today (Active) or yesterday (At Risk), else 0
**And** `api/src/domain/` imports nothing from any shell — no express, better-sqlite3, clock, or `process.env`; argless `new Date()`, `Date.now()`, and `Intl` without explicit `timeZone` are absent; all date arithmetic lives in `api/src/domain/dates.ts` as calendar Y-M-D operations (never seconds arithmetic); and no external date library exists in either workspace.

*AC 1.1.4 — Domain edge-case matrix fully unit-tested (FR-19, FR-21, NFR-5, SM-1, addendum matrix)*
**Given** the addendum's edge-case matrix expressed as plain-data Vitest cases with fixed `now` and `timezone`
**When** `npm test` runs
**Then** the domain suite passes covering at minimum: timezone day-boundary (same instant → different Local Dates in `Pacific/Auckland` vs `America/Los_Angeles`, each honored), missed-day reset (completed until two days ago → Broken 0), same-day idempotency at the domain contract, DST spring-forward and fall-back days each counting as one calendar date with runs unbroken, leap day Feb 28→29→Mar 1 consecutive, year boundary Dec 31→Jan 1 consecutive, 23:59 + 00:01 completions as two consecutive days, never-completed → Not Started (not Broken), Active at 23:59 → At Risk at an 00:01 read with the same length, and At Risk → Broken after a further midnight — approximately 20 cases in total.

*AC 1.1.5 — Create and list habits via API (FR-1 API surface, AD-8, AD-15, AD-16)*
**Given** the running API
**When** `POST /api/habits` receives `{ name, emoji?, timezone }`
**Then** it returns 200 with a full HabitRow `{ id, name, emoji, archived, completedToday, streak }` in the Not Started state, with name trimmed and validated (empty/whitespace → 400 `NAME_REQUIRED`; over 100 UTF-16 code units → 400 `NAME_TOO_LONG`; duplicates allowed), and emoji trimmed with empty canonicalized to null (over 16 UTF-16 code units → 400 `EMOJI_TOO_LONG`; the wire value is null or a non-empty string, never `""` — pinned by an API test)
**And** `GET /api/habits?timezone=` returns 200 with all habits including archived, ordered by id, every row carrying a freshly recomputed streak.

*AC 1.1.6 — Check-in end-to-end (FR-7, FR-13, FR-18, AD-6, AD-16)*
**Given** a habit with no Completion for today
**When** `POST /api/habits/:id/checkins` receives `{ date, timezone }` where date is today in that timezone
**Then** it returns 200 with the full updated HabitRow whose streak is `{ state: 'active', length: n+1-or-1 }` recomputed from all stored dates, and `completedToday` equals the stored date
**And** the Completion is stamped with exactly the request's date (write-time stamping — a later read with a different timezone never reinterprets it, pinned by the NYC→Tokyo travel test).

*AC 1.1.7 — Same-day idempotency as a storage guarantee (FR-8, SM-2)*
**Given** a habit already checked in for a Local Date
**When** a duplicate `POST …/checkins` arrives for the same date (retry, replay, or race)
**Then** the insert is an `INSERT OR IGNORE` no-op against `UNIQUE(habit_id, local_date)`, the response is 200 success with the unchanged streak, and exactly one completion row exists
**And** the SM-2 smoke sequence passes as an API test: create → check in → streak 1 → duplicate check-in → still 1.

*AC 1.1.8 — Undo by explicit date (FR-9, AD-6, AD-16)*
**Given** a habit with a Completion for date D (today or yesterday in the request timezone)
**When** `DELETE /api/habits/:id/checkins/D?timezone=` arrives
**Then** it returns 200 with the HabitRow recomputed from the remaining Completions — undoing today falls back to At Risk if yesterday is completed, else Broken or Not Started, never damaging the run ending yesterday (undo-after-midnight deletes the pre-midnight date, pinned by test)
**And** deleting an absent in-window Completion is a 200 no-op returning the current HabitRow.

*AC 1.1.9 — Two-date window and timezone validation (FR-10, FR-22, AD-6, AD-7, NFR-4)*
**Given** any checkin write (POST or DELETE)
**When** the target date is after today or two-plus days before today, evaluated in the request's IANA Timezone at the server's Reference Time
**Then** the API responds 400 `DATE_OUT_OF_WINDOW` and writes nothing, while a yesterday-dated request is accepted (near-midnight race window) — both endpoints validated by the same shared functions
**And** any request whose timezone is missing or not in `Intl.supportedValuesOf('timeZone')` — including deprecated aliases like `US/Pacific` — gets 400 `INVALID_TIMEZONE` (canonical accepted / alias rejected pinned by unit test), and no timezone or date input ever produces a 5xx.

*AC 1.1.10 — Total error contract (AD-9, NFR-4)*
**Given** any non-2xx outcome on `/api/*`
**When** the response is produced
**Then** one terminal error middleware emits `{ error: { code, message } }` with a code from the fixed set (`INVALID_TIMEZONE`, `INVALID_DATE`, `DATE_OUT_OF_WINDOW`, `NAME_REQUIRED`, `NAME_TOO_LONG`, `EMOJI_TOO_LONG`, `HABIT_NOT_FOUND`, `INVALID_BODY`, `NOT_FOUND`, `INTERNAL`) and a human-actionable message — including body-parse failures (`INVALID_BODY`) and unmatched paths (`NOT_FOUND`)
**And** validation precedence — id grammar `^[1-9][0-9]*$` → timezone → date format (`INVALID_DATE` for non-`YYYY-MM-DD` or impossible dates) → date window → habit existence (404 `HABIT_NOT_FOUND`) — is pinned by one shared supertest run against both route families.

*AC 1.1.11 — Injected clock, single read per request (AD-3, NFR-5)*
**Given** the Express app factory under supertest with `:memory:` SQLite and an injected fake clock
**When** a request executes
**Then** the clock constructed at the composition root (`api/src/index.ts`) is read exactly once at route entry, and that single `now` feeds window validation and every `computeStreak` call in the request — pinned by a fake-clock test that ticks per read
**And** midnight transitions materialize purely on read (Active at 23:59 → At Risk on an 00:01 read) with no scheduler, timer, or cache anywhere; the streak is never stored, cached, or incremented.

### Story 1.2: Manage Habits on the Daily List

As a habit tracker user,
I want to create, rename, archive, and unarchive my habits on one calm screen,
So that my Daily List always shows exactly the habits I am currently building — with history never destroyed.

**Acceptance Criteria:**

*AC 1.2.1 — PATCH with partial semantics (FR-2, FR-3, FR-4, AD-15, AD-16)*
**Given** an existing habit
**When** `PATCH /api/habits/:id` receives any subset of `{ name?, emoji?, archived?, timezone }`
**Then** absent keys leave fields unchanged, `emoji: null` clears the emoji, a present `name` passes create-time validation (absent is never `NAME_REQUIRED`), a timezone-only body is a 200 no-op returning the current HabitRow, and every success returns 200 with the full recomputed HabitRow
**And** renaming alters neither Completions nor streak (same Reference Time → byte-identical `{state, length}`, pinned by API test), archiving preserves every completion row, the `archived` flag never gates completion writes, and an unknown id yields 404 `HABIT_NOT_FOUND`.

*AC 1.2.2 — Design tokens and single-column layout (UX-DR1, UX-DR13)*
**Given** the web app renders
**When** any surface is displayed
**Then** all colors, typography roles, spacing, and radii come from CSS custom properties matching the DESIGN.md token set — warm-neutral palette with structurally no red token, system font stack only, light mode only
**And** the layout is a single centered column, max-width 40rem, 20px gutters (16px under 480px), rows separated by the 8px list gap, with no breakpoint layout changes and no hover-dependent affordances.

*AC 1.2.3 — Header with the trusted date (UX-DR2, AD-17)*
**Given** the app is open
**When** the header renders
**Then** it shows "Today" plus the current Local Date computed by the single `todayLocalDate(timezone, now?)` helper in `web/src/api/`, co-located with `Intl` timezone auto-detection, and re-renders after every refetch
**And** a web unit test pins the helper at a simulated near-midnight instant in a non-UTC zone, and no code in `web/` derives dates via `toISOString()`, `getUTC*`, or any locale-defaulting API.

*AC 1.2.4 — Daily List cold load (FR-5, FR-6, AD-8, UX-DR14)*
**Given** habits exist
**When** the app mounts
**Then** the single fetch-client module (the only network code in `web/`) issues `GET /api/habits?timezone=` and the list renders directly — no spinner, no skeleton — showing one row per non-archived habit in creation (id) order: emoji before name when present (no placeholder otherwise), the state line from the microcopy registry, and the server-returned streak count or dash
**And** client state is one `useReducer` holding `HabitRow[]` in `App`, rows render only server-returned values (no client streak math), and archived rows are excluded from the Daily List display.

*AC 1.2.5 — Add a habit with the composer (FR-1, UX-DR6, UX-DR11)*
**Given** the collapsed "+ Add habit" ghost row
**When** the user expands it, types a name (and optionally a free-text emoji), and submits via Enter or "Add"
**Then** on success the composer collapses and the new habit appends at the end of the list as Not Started with a grey dash — never a zero
**And** an empty/whitespace name renders "Give your habit a name." and an over-length name renders "That name is too long." inline under the name field in amber (mapped from `NAME_REQUIRED`/`NAME_TOO_LONG` codes), the field keeps focus, nothing submits, and Esc collapses and clears the composer.

*AC 1.2.6 — Rename and archive via the row menu (FR-2, FR-3, UX-DR7)*
**Given** a habit row's always-visible 44px "⋯" trigger
**When** the user opens it
**Then** a two-item popover (Rename, Archive) appears — the app's only floating element, one level deep, closing on Esc, outside tap, or action
**And** Rename turns the row's name and emoji into inline prefilled fields where Enter saves and Esc cancels with the streak display unchanged, while Archive removes the row from the Daily List immediately with no confirmation and increments the archived-disclosure count.

*AC 1.2.7 — Archived disclosure and unarchive (FR-4, UX-DR8)*
**Given** at least one archived habit
**When** the Daily List renders
**Then** a collapsed "Archived (n)" disclosure appears at the bottom (absent otherwise, collapsed by default on every load), expanding to rows with emoji + name in faint ink and an "Unarchive" action, with no streak display on archived rows
**And** Unarchive returns the habit to its creation-order position with the server-recomputed streak honestly reflecting days elapsed while archived (e.g. a run that ended two days ago comes back Broken).

*AC 1.2.8 — Empty state (FR-6, UX-DR9)*
**Given** no non-archived habits exist
**When** the list renders
**Then** the sentence "Add a habit, do it daily, and watch your streak grow." appears above the add-composer — no illustration, no onboarding tour
**And** the same treatment shows when all habits are archived, with the archived-disclosure still visible below.

*AC 1.2.9 — Web behavior tests*
**Given** the Vitest + @testing-library/react + jsdom suite with a mocked fetch client
**When** `npm test` runs
**Then** tests cover: composer success and both validation errors, rename save/cancel, archive removing the row and incrementing the disclosure, unarchive restoring creation-order position, empty state in both variants, and row order stability across those interactions.

### Story 1.3: One-Tap Check-in and Undo

As a habit tracker user,
I want to check a habit off with one tap and undo a mis-tap by tapping again,
So that keeping my streak alive takes seconds and a wrong tap is never scary.

**Acceptance Criteria:**

*AC 1.3.1 — The row is a toggle (FR-7, FR-9, FR-18, AD-8, AD-17, UX-DR3)*
**Given** a habit row not completed today
**When** the user taps or clicks anywhere on the row (the "⋯" zone excluded)
**Then** the client sends `POST /api/habits/:id/checkins` with `{ date: todayLocalDate(timezone), timezone }` and re-renders the row from the returned HabitRow in the same interaction — At Risk with run n becomes Active n+1; Broken or Not Started becomes Active 1 — with no page refresh, confirmation, or toast
**And** tapping a row already completed today sends `DELETE …/checkins/:date` with exactly the row's `completedToday` value (never a client-recomputed date — pinned by a test where `completedToday` is yesterday-dated after a cross-midnight session), returning the row to whatever the remaining Completions imply.

*AC 1.3.2 — Check indicator mirrors completion (UX-DR4)*
**Given** any habit row
**When** it renders
**Then** the 24px check-indicator is an empty outlined circle when `completedToday === null` and a flame-filled circle with checkmark when non-null — branching on `completedToday !== null`, never on `state`
**And** the indicator is purely presentational, not a separate tap target.

*AC 1.3.3 — Write in flight and write failure (UX-DR14, EXPERIENCE state patterns)*
**Given** a tap whose request is in flight
**When** further taps land on the same row
**Then** they are ignored until the response arrives (presentation hygiene — correctness is the server's storage guarantee), with no spinner
**And** on write failure the row stays in its pre-tap state, the "Can't reach the local server." line with Retry appears above the list, and the UI never renders a streak value the server did not return.

*AC 1.3.4 — Error state on cold-load failure (UX-DR10)*
**Given** the initial fetch fails
**When** the app renders
**Then** the error-state replaces the list — header stays — with "Can't reach the local server." and a Retry button that re-runs the initial fetch
**And** unmappable errors (network failure, 5xx, unknown code) always fall back to the `error.server` treatment.

*AC 1.3.5 — Midnight materializes via visibility refetch (FR-19, FR-20, AD-10, UX-DR14)*
**Given** the app was left open across midnight
**When** the window regains visibility or focus
**Then** the client silently refetches `GET /api/habits` and re-renders rows to the server's current truth — an Active row with no new Completion now shows At Risk with the same length — with no spinner, no layout shift, no reorder
**And** no timer, countdown, or push channel exists anywhere in `web/`.

*AC 1.3.6 — Accessible toggle semantics (UX-DR12)*
**Given** any habit row
**When** rendered and operated by keyboard or screen reader
**Then** the row is a `button` with `aria-pressed` equal to done-today and accessible name "{emoji} {name}, {state line}", Tab traverses rows in creation order then composer then disclosure, Enter/Space toggles the focused row, and the "⋯" trigger is separately focusable
**And** streak changes announce via a polite `aria-live` region — "Checked in — {n}-day streak." (singular "1-day" handled) after check-in, "Check-in removed." after undo.

*AC 1.3.7 — Interaction bans hold (FR-6, UX-DR14)*
**Given** any check-in or undo interaction
**When** it completes
**Then** the list order never changes mid-interaction, and no confirmation dialog, success toast, drag/swipe/long-press gesture, optimistic streak render, or client-side streak computation exists
**And** web tests cover: check-in body carries the helper-computed date, undo sends `completedToday` verbatim, in-flight tap ignoring, write-failure rollback with error line, visibility refetch, and both aria-live announcements.

### Story 1.4: Streak States You Can Read at a Glance

As a habit tracker user,
I want each habit's streak state legible at a glance — alive, at risk, broken, or not started,
So that I can answer "is my streak alive?" within one second of opening the app, and the number never lies about what it counts.

**Acceptance Criteria:**

*AC 1.4.1 — Four-state visual vocabulary (FR-14–FR-17, FR-23, UX-DR5)*
**Given** a HabitRow from the server
**When** the streak-display renders
**Then** it shows exactly: Active = solid flame in flame color + count; At Risk = hollow (outline) flame in amber + count; Broken = grey `0` with no flame; Not Started = grey `—` dash with no count — a dash, never a zero
**And** counts use the count typography with `font-variant-numeric: tabular-nums`, and the trailing zone reserves 4-digit width so a 1000-day streak never truncates or wraps the row.

*AC 1.4.2 — State lines from the microcopy registry (FR-15, FR-16, UX-DR11)*
**Given** each of the four states
**When** the state line renders
**Then** it shows the registry string verbatim: "Done today" / "Check in to keep your {n}-day streak" / "Missed a day — tap to start a new streak" / "Not started yet", with `{n}` interpolated and singular "1-day" handled
**And** the At Risk count is the server-returned run ending yesterday — the same number as yesterday's Active, with only glyph and copy changing — and the Broken line carries the reset rule so it is never learned by surprise.

*AC 1.4.3 — Done-today row treatment (FR-6, UX-DR3, DESIGN tokens)*
**Given** a row completed today
**When** it renders
**Then** the row background switches to flame-tint and the name dims by token switch (ink → ink-muted), never by opacity
**And** together with the filled check-indicator, a checked-in habit is unmistakable at a single glance.

*AC 1.4.4 — Legibility without color (FR-23, NFR-2, UX-DR12)*
**Given** the rendered Daily List in grayscale
**When** the four states are compared
**Then** solid flame, hollow flame, numeral 0, and dash remain four distinct silhouettes, each accompanied by its distinct text label — color is never the only channel
**And** flame color appears only on "alive today" elements and amber only on At Risk and validation text; no red exists anywhere in the UI.

*AC 1.4.5 — Honest, calm state tones (FR-15, FR-16, EXPERIENCE voice)*
**Given** the At Risk and Broken states
**When** they render
**Then** At Risk reads as encouragement — hollow amber flame plus the keep-your-streak line, with no countdown, alarm styling, or urgency chrome — and Broken is quiet: grey zero, copy leading with the restart action, no modal, badge, or guilt copy
**And** no notification, timer, or celebration chrome (confetti, badges, milestone bolding) exists in the MVP.

*AC 1.4.6 — Accessibility floor completion (UX-DR12)*
**Given** the complete single screen
**When** audited
**Then** every interactive element shows the 2px focus ring offset 2px (never suppressed), touch targets hold rows ≥ 56px and "⋯" ≥ 44px, and under `prefers-reduced-motion` the check-indicator fill and row-tint transitions become instant
**And** all text meets WCAG 2.2 AA contrast per the token set (ink ramp, flame, and amber all ≥ 4.5:1 on their backgrounds; glyphs ≥ 3:1).

*AC 1.4.7 — One-second answer (NFR-1, SM-3)*
**Given** a populated database and a cold app open
**When** the Daily List renders
**Then** every row's state is legible by icon + color + text within one second on a local machine, with no skeleton or progressive reveal delaying it
**And** web tests cover: rendering fixtures for each of the four states (including a 4-digit count), singular microcopy, the grayscale-distinct glyph elements, done-row token switch, and reduced-motion behavior.
