---
name: bmad-habit-demo
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: functional core, imperative shell
scope: Full MVP of the personal habit tracker — Habit Management, Daily Check-in & Undo, Streaks (flagship)
status: final
created: 2026-07-05
updated: 2026-07-05
binds:
  - FR-1–FR-23
  - NFR-1–NFR-5
sources:
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/addendum.md
  - _bmad-output/planning-artifacts/ux-designs/ux-bmad-habit-demo-2026-07-05/EXPERIENCE.md
  - _bmad-output/planning-artifacts/ux-designs/ux-bmad-habit-demo-2026-07-05/DESIGN.md
  - demo-run/inputs/concept.md
companions: []
---

# Architecture Spine — bmad-habit-demo

## Design Paradigm

**Functional core, imperative shell.** The streak computation — the product's flagship and its entire correctness story — is a pure core with zero I/O and zero ambient reads, living in `api/src/domain/`. Everything that touches the world wraps it: the Express HTTP layer (`api/src/http/`), the SQLite repository (`api/src/db/`), and the React client (`web/`), which is a rendering shell over server responses — it computes no streak values; its only date computation is the single Local-Date helper of AD-17.

```mermaid
graph LR
  WEB["web/ — React SPA (rendering shell)"] -->|"HTTP /api/* — the only coupling"| HTTP["api/src/http — routes + validation (imperative shell)"]
  ROOT["api/src/index.ts — composition root (creates clock + db)"] --> HTTP
  HTTP --> DOMAIN["api/src/domain — streak.ts, dates.ts (pure core)"]
  HTTP --> DB["api/src/db — repository, all SQL (imperative shell)"]
```

This diagram is a rule: arrows may never be added pointing out of `DOMAIN`, and `WEB` may never grow a second edge.

## Invariants & Rules

### AD-1 — Fixed stack and monorepo fence `[ADOPTED]`

- **Binds:** all
- **Prevents:** relitigating stakeholder-fixed technology; a third workspace appearing to "share code"; a component library, CSS framework, or router slipping into a one-screen app
- **Rule:** React + Vite (Vitest) in `web/`; Node.js + Express JSON API in `api/`; SQLite via better-sqlite3, one local file; npm workspaces with exactly `api/` and `web/`. No substitutions, no additional workspaces in MVP. `web/` is plain React + CSS (UX-fixed): no component library, no CSS framework, no router, no state-management or data-fetching library.

### AD-2 — Dependency direction `[ADOPTED: determinism half; paradigm mapping is this spine's]`

- **Binds:** all
- **Prevents:** hidden time/IO coupling that breaks NFR-5; domain logic acquiring Express, SQL, or clock imports
- **Rule:** Dependencies point inward per the paradigm diagram. `api/src/domain/` imports nothing from any shell — no `express`, no `better-sqlite3`, no clock, no `process.env`. The clock is constructed once at the composition root (`api/src/index.ts`) and passed down as a value.

### AD-3 — Deterministic streak signature `[ADOPTED]`

- **Binds:** FR-11, FR-12, NFR-5, all domain code
- **Prevents:** ambient `new Date()` / locale reads making edge-case tests non-deterministic; a second streak implementation growing in SQL or React
- **Rule:** Exactly one canonical streak implementation: `computeStreak(completionDates: string[], timezone: string, now: Date): { state: StreakState, length: number }` in `api/src/domain/streak.ts`. `completionDates` is by contract a **strictly ascending, duplicate-free** array of `YYYY-MM-DD` strings (behavior on unsorted or duplicated input is out of contract; the repository owns the guarantee — AD-12). Forbidden inside `api/src/domain/`: argless `new Date()`, `Date.now()`, `Intl` calls without an explicit `timeZone`, environment reads. Every caller supplies `now` and `timezone` explicitly, and each HTTP request reads the injected clock **exactly once at route entry** — that single `now` feeds window validation and every `computeStreak` call in the request (pinned by a fake-clock test that ticks per read).

### AD-4 — Recompute, don't adjust `[ADOPTED]`

- **Binds:** FR-11, FR-18, FR-19
- **Prevents:** cached-streak drift; undo-specific compensating arithmetic; cache-invalidation machinery; clients deriving state from a bare number
- **Rule:** The streak is never stored, cached, or incremented — no streak column, no cache layer. Every read and every write response recomputes `{state, length}` via AD-3, and the pair always travels together. The client renders it verbatim and never re-derives it (PRD §5).

### AD-5 — Completions are immutable date facts `[ADOPTED]`

- **Binds:** FR-8, FR-13
- **Prevents:** timestamp-based reinterpretation of history; app-layer-only idempotency losing a double-tap race
- **Rule:** A Completion is the pair `(habit_id, local_date)` with `local_date` an ISO `YYYY-MM-DD` string stamped from the request at write time — no timestamp columns exist. `UNIQUE(habit_id, local_date)` in the schema plus `INSERT OR IGNORE` makes same-day idempotency a storage-layer guarantee; completions reference habits with `ON DELETE CASCADE`. A stored Completion's date is never reinterpreted when a later request supplies a different timezone.

### AD-6 — Two-date write window for both completion writes *(decides PRD Open Question 1)*

- **Binds:** FR-9, FR-10
- **Prevents:** POST and DELETE diverging on date bounds; crafted requests rewriting or deleting arbitrary history; 404-vs-200 drift on no-op writes
- **Rule:** `POST …/checkins` and `DELETE …/checkins/:date` validate identically: the target date must equal today or yesterday, evaluated in the request's IANA Timezone at the server's Reference Time; anything else → 400 `DATE_OUT_OF_WINDOW`. Yesterday exists solely for the near-midnight race (check-in) and undo-after-midnight (delete). In-window no-op writes — a duplicate check-in, a delete of an absent Completion — succeed and return the recomputed HabitRow. The `archived` flag never gates completion writes; it is display-tier only.

### AD-7 — Timezone is an explicit, validated parameter on every request

- **Binds:** FR-12, FR-22, NFR-4
- **Prevents:** an endpoint silently defaulting to server locale or UTC; alias-vs-canonical validation drift
- **Rule:** Every `/api/habits*` request carries `timezone` — query parameter on GET/DELETE, body field on POST/PATCH. The client obtains it once per request from `Intl.DateTimeFormat().resolvedOptions().timeZone` (auto-detected; no settings surface exists). Missing or invalid → 400 `INVALID_TIMEZONE`. Validation is membership in `Intl.supportedValuesOf('timeZone')` (canonical identifiers only — rejects deprecated aliases like `US/Pacific`, verified against MDN), pinned by a unit test asserting both directions: canonical accepted, alias rejected. The server's locale and clock zone are never consulted for any date decision. Browser-vs-Node ICU skew (a legitimately detected zone missing from the server's list) is an accepted risk alongside the PRD's trusted-client risk — same-machine deployment keeps the two databases in the same era; if it ever fires, `INVALID_TIMEZONE` on the initial GET renders the standard error-state, which is honest (nothing will work until it's resolved).

### AD-8 — Wire contract

- **Binds:** FR-6, FR-7, FR-18; all endpoints; web↔api boundary
- **Prevents:** state-enum spelling drift (`AT_RISK` vs `at-risk`); per-endpoint response shapes; nullable-streak branching; hidden runtime coupling between workspaces
- **Rule:** `HabitRow = { id: number, name: string, emoji: string | null, archived: boolean, completedToday: string | null, streak: { state, length } }` with `state` exactly one of `'active' | 'at-risk' | 'broken' | 'not-started'` and `length` always a number (0 for broken/not-started). `completedToday` is the `local_date` of the Completion that makes the state `active` (evaluated in the request's timezone at the request's single Reference Time), else `null`; the check-indicator and the row's toggle branch render from `completedToday !== null` — never from `state` — and Undo sends `DELETE` with **exactly** `completedToday`, never a client-recomputed date (this is what makes undo-after-midnight correct by construction). Every write returns the full updated HabitRow with a freshly recomputed streak. `GET /api/habits` returns all habits including archived, ordered by `id` (creation order, FR-6); the shape is uniform — archived rows carry a streak too, and the *display* exclusion of archived streaks (FR-3) is the client's job per the UX spines. HTTP is the only runtime coupling between `web/` and `api/`, and the endpoint stays a clean JSON contract any local client could consume (addendum's 10-year bet).

### AD-9 — Error contract

- **Binds:** FR-1, FR-10, FR-22, NFR-4
- **Prevents:** ad-hoc error payloads per route; the client string-matching on messages; 5xx leaking for malformed input; 400-vs-404 precedence drifting between route families
- **Rule:** The envelope `{ error: { code, message } }` is **total** over `/api/*` — every non-2xx response carries it, including `express.json()` parse failures and unmatched routes, enforced by one terminal error middleware. The code set is fixed: `INVALID_TIMEZONE`, `INVALID_DATE`, `DATE_OUT_OF_WINDOW`, `NAME_REQUIRED`, `NAME_TOO_LONG`, `EMOJI_TOO_LONG`, `HABIT_NOT_FOUND`, `INVALID_BODY` (unparseable/non-object body), `NOT_FOUND` (unmatched path), `INTERNAL` (500 — genuine faults only; never user input). `INVALID_DATE` means: fails `^\d{4}-\d{2}-\d{2}$` or is not a real calendar date; the date and timezone validators are single functions in `api/src/http/` imported by every route ("identical validation" = same function). Check precedence for every `/api/habits*` request: (1) id grammar `^[1-9][0-9]*$`, else 404 `HABIT_NOT_FOUND`; (2) timezone; (3) date format; (4) date window; (5) habit existence → 404 — pinned by one shared supertest run against both route families. Messages are human-actionable; the client maps codes to the UX microcopy registry and treats anything it cannot map (network error, 5xx, unknown code) as `error.server` with Retry.

### AD-10 — Schedulerless and pull-only

- **Binds:** FR-19, FR-20
- **Prevents:** a midnight cron/timer/push channel appearing to "fix" stale streaks; client countdowns
- **Rule:** No scheduled job, timer, cache invalidation, or push channel (WebSocket/SSE) exists anywhere for streaks. Midnight transitions materialize on read (AD-4 with a later `now`). The client refetches the full list on `visibilitychange`/window focus and renders responses verbatim; a write-in-flight row ignores further taps as presentation hygiene, but correctness never depends on it (AD-5 is the guarantee).

### AD-11 — One date module, no date libraries

- **Binds:** FR-12, FR-21
- **Prevents:** multiple coexisting date libraries; epoch-arithmetic DST bugs (`now − 86400s` as "yesterday")
- **Rule:** All server-side date/timezone handling lives in `api/src/domain/dates.ts`: local-date-from-instant via built-in `Intl.DateTimeFormat` with an explicit `timeZone`; "yesterday" and consecutiveness are pure calendar arithmetic on Y-M-D values, never seconds arithmetic. No external date library (luxon, date-fns, moment, dayjs) — in either workspace. A future Temporal-API swap touches exactly this file. The client's one permitted date computation is AD-17's helper.

### AD-12 — Single mutation path

- **Binds:** FR-1–FR-4, FR-7–FR-9; all writes
- **Prevents:** SQL smeared into routes; HTTP concerns in the repository; triggers or background writers mutating state
- **Rule:** Every write flows route → validation (timezone, window, limits) → repository → domain recompute → HabitRow response. All SQL lives in `api/src/db/` as prepared statements over synchronous better-sqlite3 (single process serializes writes at single-user scale). Routes contain no SQL; the repository contains no HTTP concerns; no database triggers. The db module owns bootstrap: on open it creates the data directory if absent, applies idempotent DDL (`CREATE TABLE IF NOT EXISTS`, including the AD-5 constraints), and sets `PRAGMA foreign_keys = ON` — no separate init step. The repository also owns AD-3's data contract: every completion-dates query ends `ORDER BY local_date ASC` (pinned by a test inserting out of date order).

### AD-13 — TypeScript strict; types cross the boundary, runtime never does

- **Binds:** all source
- **Prevents:** JS/TS mix; the wire contract being retyped by hand in `web/` and drifting
- **Rule:** TypeScript strict mode in both workspaces. The wire-contract types (HabitRow, StreakState, error codes, the AD-16 route table) are declared once in `api/src/http/contract.ts`; `web/` imports them **type-only** via a pinned mechanism — a `web/tsconfig.json` path alias (`@contract` → `../api/src/http/contract.ts`) with `verbatimModuleSyntax` enabled in both workspaces, so a runtime value import fails the build. No runtime value crosses the workspace boundary except over HTTP.

### AD-14 — One origin, relative URLs

- **Binds:** NFR-3; deployment & environments
- **Prevents:** CORS middleware and absolute-host config appearing; dev and prod diverging on how the client reaches the API
- **Rule:** The web client calls relative `/api/*` URLs only. Dev: Vite dev server proxies `/api` → Express on port 3001 (root `npm run dev` runs both). Personal use: one Express process serves the built `web/dist` statics and the API from the same origin (`npm start` after `npm run build`). No CORS middleware, no telemetry, no non-local network. SQLite file defaults to `<api package dir>/data/habits.db` — resolved from the api package directory (`import.meta.dirname`-anchored), never `process.cwd()` — gitignored, overridable via `HABITS_DB_PATH`; tests use `:memory:`.

### AD-15 — Input limits and canonicalization *(exact values delegated to architecture by PRD FR-1)*

- **Binds:** FR-1, FR-2, FR-5
- **Prevents:** two builders picking different "practical maximums"; whitespace names slipping through one path; `""`-vs-`null` emoji drift making "clear the emoji" a coin flip
- **Rule:** `name` is required on create, trimmed before validation, 1–100 UTF-16 code units after trim (empty/whitespace-only → 400 `NAME_REQUIRED`; over → 400 `NAME_TOO_LONG`); duplicate names are allowed — no `UNIQUE(name)` constraint (PRD §11). `emoji` is optional free text; trimmed, then ≤ 16 UTF-16 code units (accommodates ZWJ sequences; over → 400 `EMOJI_TOO_LONG`), no single-grapheme enforcement — FR-1's free-text assumption supersedes the glossary's "single pictorial character" phrasing. Empty or whitespace-only emoji canonicalizes to SQL `NULL`: the wire value is `null` or a non-empty trimmed string, never `""` (pinned by API test); FR-5's client check is `emoji !== null`. PATCH partial semantics: an absent key means unchanged; `emoji: null` clears; `name`, when present, passes the create-time validation (absent is never `NAME_REQUIRED`); a PATCH carrying only `timezone` is a 200 no-op returning the current HabitRow.

### AD-16 — The route table is the whole API

- **Binds:** FR-1–FR-10; every endpoint; web↔api boundary
- **Prevents:** web and api building different APIs (archive as a PATCH `archived` field vs verb endpoints) that only fail at integration; 201/204-vs-200 drift between fetch client and routes
- **Rule:** These five routes are the complete API — no other routes exist, and every success is `200` with a JSON body (`HabitRow` or `HabitRow[]`; `201`/`204` are forbidden). `contract.ts` exports the table (methods + paths) so `web/` consumes it type-only rather than retyping strings.

| Operation | Method + path | Request | Success |
| --- | --- | --- | --- |
| List | `GET /api/habits?timezone=` | — | 200 `HabitRow[]` |
| Create | `POST /api/habits` | `{ name, emoji?, timezone }` | 200 `HabitRow` |
| Rename / emoji / archive / unarchive | `PATCH /api/habits/:id` | `{ name?, emoji?, archived?, timezone }` — partial semantics per AD-15 | 200 `HabitRow` |
| Check-in | `POST /api/habits/:id/checkins` | `{ date, timezone }` | 200 `HabitRow` |
| Undo | `DELETE /api/habits/:id/checkins/:date?timezone=` | — | 200 `HabitRow` |

### AD-17 — The client's one date computation

- **Binds:** FR-7, FR-12, FR-13; `web/`
- **Prevents:** a `toISOString()`/UTC-derived check-in date silently crediting the wrong day near midnight — the flagship's top failure mode, invisible to server-side tests because the wire request is well-formed; the header and the check-in body disagreeing about what day it is
- **Rule:** `web/` computes exactly one date-shaped value: today's Local Date, in one function co-located with timezone detection in `web/src/api/` (`todayLocalDate(timezone: string, now?: Date): string`, implemented via `Intl.DateTimeFormat` with the explicit detected `timeZone`). The header date and the check-in `date` field consume this single helper; Undo does not — it sends AD-8's `completedToday` verbatim. Deriving a date via `toISOString()`, `getUTC*`, or any locale/zone-defaulting API is forbidden in `web/`. Pinned by a web unit test at a simulated near-midnight instant in a non-UTC zone.

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming | DB columns `snake_case`; JSON fields `camelCase`; streak states kebab-case string literals (AD-8); REST plural nouns (`/habits`, `/checkins`); domain files `streak.ts`, `dates.ts` |
| IDs | SQLite `INTEGER PRIMARY KEY AUTOINCREMENT`; travels as JSON number; creation order = id order (serves FR-6 row ordering) |
| Dates & timezones | ISO `YYYY-MM-DD` strings; canonical IANA zone names; no timestamps in domain data (AD-5) |
| Error shape | `{ error: { code, message } }`, codes `UPPER_SNAKE` from AD-9's fixed set |
| Config | Env vars only: `PORT` (default 3001), `HABITS_DB_PATH` (default `api/data/habits.db`); no config files |
| Logging | Errors to stderr only; no request logging, no telemetry (NFR-3) |
| Auth | None by design — single user, local origin (PRD §5) |
| State mutation | Single path per AD-12; client state is one `useReducer` holding `HabitRow[]` in `App`, replaced from write responses; one fetch-client module (`web/src/api/`) is the only network code |
| Testing | Vitest in both workspaces; domain = plain-data unit tests over pure functions (the ~20-case addendum matrix, fixed `now`/`timezone`); API = supertest against the Express app factory with `:memory:` SQLite + injected fixed clock; web = @testing-library/react (+ its required @testing-library/dom sibling) + jsdom; root `npm test` runs every workspace suite (SM-1) |

## Stack

Verified current 2026-07-05 (nodejs.org, MDN, context7 registry queries).

| Name | Version |
| --- | --- |
| Node.js | 24 (Active LTS; `engines >= 24`) |
| TypeScript | 6.0 |
| React | 19.2 |
| Vite | 8.0 |
| Vitest | 4.1 |
| Express | 5.2 |
| better-sqlite3 | 12.6 |
| supertest | latest at scaffold (unpinned — registry unreachable during authoring; pin in Story 1.1) |
| @testing-library/react | latest at scaffold (unpinned — same; requires the @testing-library/dom sibling) |

Re-confirm latest versions at scaffold time; the code owns these pins once `package.json` exists.

## Structural Seed

```text
bmad-habit-demo/
  package.json            # workspaces: api, web — root scripts: dev, build, start, test
  api/
    src/
      domain/             # pure core: streak.ts, dates.ts (+ plain-data test matrix)
      db/                 # schema + repository — all SQL lives here
      http/               # Express app factory, routes, validation, contract.ts (wire types)
      index.ts            # composition root: clock, db handle, app wiring, listen
    data/                 # habits.db (gitignored; HABITS_DB_PATH overrides)
  web/
    src/
      api/                # fetch client — the only network code; also detects the IANA timezone (Intl)
      components/         # header, habit-row, add-composer, row-menu, archived-disclosure, …
      App.tsx             # the single screen; owns HabitRow[] state
```

Core entities — two tables, nothing else:

```mermaid
erDiagram
  HABIT ||--o{ COMPLETION : "has 0..n date facts"
```

The write path every mutation follows (check-in shown; AD-12):

```mermaid
sequenceDiagram
  participant W as web (habit-row tap)
  participant H as api/http (route + validation)
  participant D as api/db (repository)
  participant C as api/domain (computeStreak)
  W->>H: POST /api/habits/7/checkins { date, timezone }
  H->>H: timezone canonical? date in {today, yesterday}?
  H->>D: INSERT OR IGNORE completion (7, date)
  H->>D: SELECT completion dates for habit 7
  D-->>H: dates[]
  H->>C: computeStreak(dates, timezone, clock.now())
  C-->>H: { state, length }
  H-->>W: 200 HabitRow — the row re-renders from this response
```

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| Habit Management (FR-1–FR-6) | `api/src/http` habits routes + `api/src/db`; `web` add-composer, row-menu, archived-disclosure | AD-8, AD-9, AD-12, AD-15, AD-16 |
| Check-in & Undo (FR-7–FR-10, FR-13) | `api/src/http` checkins routes + `api/src/db` | AD-5, AD-6, AD-7, AD-12, AD-16, AD-17 |
| Streak computation (FR-11, FR-12, FR-14–FR-19, FR-21) | `api/src/domain/streak.ts` + `dates.ts` | AD-2, AD-3, AD-4, AD-11 |
| Timezone validation (FR-22) | `api/src/http` validation | AD-7, AD-9 |
| Streak presentation (FR-23, NFR-1, NFR-2) | `web/` components per UX spines | AD-8, AD-10; EXPERIENCE.md + DESIGN.md |
| Midnight-on-read + visibility refetch (FR-19, FR-20) | server recompute + `web` App | AD-4, AD-10 |
| Determinism & test matrix (NFR-5, SM-1) | both workspaces' Vitest suites | AD-3, Testing convention |
| Local-first privacy (NFR-3) | whole system | AD-1, AD-14 |
| Story 1.1 vertical slice (PRD §6.1) | scaffold + streaks end-to-end | every AD; Structural Seed is its checklist |

## Deferred

- **Best-streak display** — top revisit candidate (PRD note): one aggregation over already-fetched dates; adds `bestStreak` to HabitRow with zero schema change. Waits for a stakeholder yes.
- **Grace tokens / freezes; weekly-cadence habits** — the completions-by-date model and the full-date-list `computeStreak` signature absorb both without migration (the signature deliberately takes the whole date list, not a count, so cadence rules stay swappable). If leniency ever ships, frozen days must be visibly marked in the data (addendum's Duolingo lesson). Waits for real demand.
- **Hard delete of a Habit** — v2 decision per PRD; `ON DELETE CASCADE` is already in the schema, so it is one endpoint when wanted. Archive is the MVP removal affordance.
- **Milestones (7/30/100), 7-day dot strip** — PRD-tagged stretch; presentation-only, no model change.
- **Calendar heatmap, global perfect-day streak, CSV export, bounded 30-day challenge modes, badges/confetti** — zero model change when wanted; the completions table already is the export.
- **Manual row reorder** — UX deferred; creation order stands (OQ-3 resolved by UX).
- **Dark mode, PWA/offline** — UX spine: light-only, no offline claims in MVP.
- **Migration tooling** — deliberately absent; every deferred item above lands without schema migration, which is the addendum's standing architecture bet. Revisit only if that bet breaks.
- **Not deferred — rejected:** Backfill (writing Completions 2+ days past) is permanently out (PRD §5); AD-6's window is the enforcement, and no extension point is reserved for it.
