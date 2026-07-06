---
baseline_commit: 9e0a2b49204d0b789a036af2697a22d48802c727
---

# Story 1.1: Streak Core Vertical Slice with Project Scaffold

Status: in-progress

## Story

As a habit tracker user,
I want to mark a habit done today via the API and read back a correct Current Streak,
so that the number every later screen displays is computed by one pure, fully unit-tested domain function from day one.

## Acceptance Criteria

### AC 1.1.1 — Monorepo scaffold
**Given** a fresh clone on Node.js 24
**When** `npm install` completes and the root scripts are invoked
**Then**:
- Repo is an npm-workspaces monorepo with **exactly** `api/` and `web/` — no third workspace
- `npm run dev` starts Express API on port 3001 **and** Vite dev server with `/api` proxied to it
- `npm run build && npm start` serves `web/dist` statics **and** the API from one Express origin
- `npm test` runs **both** workspaces' Vitest suites (every suite must pass)
- Both workspaces compile under TypeScript strict mode with `verbatimModuleSyntax`
- `web/` resolves `@contract` path alias to `api/src/http/contract.ts` **type-only** (a runtime value import must fail the build)
- `web/` is a minimal React 19 SPA that boots — plain React + CSS only; **no** component library, CSS framework, router, state-management library, or data-fetching library
- `supertest` and `@testing-library/react` (+ `@testing-library/dom` sibling) versions are **pinned** in `package.json`

### AC 1.1.2 — SQLite schema and bootstrap
**Given** the api process opens its database
**When** the db module initializes
**Then**:
- Creates the `data/` directory if absent
- Applies idempotent DDL (`CREATE TABLE IF NOT EXISTS`) for exactly **two tables**:
  - `habits`: `id INTEGER PRIMARY KEY AUTOINCREMENT`, `name TEXT NOT NULL`, `emoji TEXT`, `archived INTEGER NOT NULL DEFAULT 0`
  - `completions`: `habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE`, `local_date TEXT NOT NULL` (YYYY-MM-DD), `UNIQUE(habit_id, local_date)`, no timestamp columns
- Sets `PRAGMA foreign_keys = ON`
- DB file defaults to `<api package dir>/data/habits.db` (resolved from `api/` package dir, **not** `process.cwd()`); `HABITS_DB_PATH` env var overrides; tests use `:memory:`
- All SQL lives in `api/src/db/` as prepared statements (synchronous better-sqlite3)
- Every completion-dates query ends `ORDER BY local_date ASC` — **pinned by a test** that inserts dates out-of-order and reads them back sorted

### AC 1.1.3 — Pure streak domain
**Given** a strictly ascending duplicate-free array of `YYYY-MM-DD` strings, a canonical IANA timezone, and an explicit `now: Date`
**When** `computeStreak(completionDates, timezone, now)` in `api/src/domain/streak.ts` is called
**Then**:
- Returns `{ state, length }` with `state` exactly one of `'active' | 'at-risk' | 'broken' | 'not-started'`
- Evaluation order: Active (today completed) → At Risk (else yesterday completed) → Broken (else any history) → Not Started
- `length` = consecutive run ending today (Active) or yesterday (At Risk), else 0
- `api/src/domain/` imports **nothing** from any shell — no `express`, no `better-sqlite3`, no clock, no `process.env`
- Forbidden inside `api/src/domain/`: argless `new Date()`, `Date.now()`, `Intl` without explicit `timeZone`, environment reads
- All date arithmetic lives in `api/src/domain/dates.ts` — calendar Y-M-D operations via `Intl.DateTimeFormat` with explicit `timeZone`, **never** seconds arithmetic
- No external date library (luxon, date-fns, moment, dayjs) in **either** workspace

### AC 1.1.4 — Domain edge-case matrix fully unit-tested
**Given** the addendum's edge-case matrix as plain-data Vitest cases with fixed `now` and `timezone`
**When** `npm test` runs
**Then** the domain suite passes covering **at minimum** (≈20 cases):
1. Same instant → different Local Dates in `Pacific/Auckland` vs `America/Los_Angeles`, each honored
2. DST spring-forward day (23h) = one calendar day; run spanning it unbroken
3. DST fall-back day (25h) = one calendar day; run unbroken
4. Leap day Feb 28 → 29 → Mar 1 consecutive
5. Year boundary Dec 31 → Jan 1 consecutive
6. 23:59 + 00:01 completions = two consecutive calendar days (not a 24h window)
7. Completions until two days ago → Broken length 0 (missed-day reset, no partial credit)
8. Never-completed → Not Started length 0, not Broken
9. Run ending today → Active, length = consecutive run ending today
10. Run ending yesterday, none today → At Risk, length = run ending yesterday
11. Same dates: `now` 23:59 → Active n; `now` 00:01 next day → At Risk n (same length; transition on read only)
12. At Risk + one more midnight → Broken 0 on next read
13. At Risk run n + today appended → Active n+1
14. Broken or Not Started + today appended → Active 1
15. Today's date removed (undo) → falls back to At Risk / Broken / Not Started; run ending yesterday undamaged
16. Gap mid-history: only the run ending today/yesterday counts
17. Determinism: identical inputs → identical result on repeated calls
18. `dates.ts` helpers: yesterday across month/year/leap boundaries; local-date-from-instant with explicit tz

### AC 1.1.5 — Create and list habits via API
**Given** the running API
**When** `POST /api/habits` receives `{ name, emoji?, timezone }`
**Then**:
- Returns 200 with full `HabitRow` `{ id, name, emoji, archived, completedToday, streak }` in Not Started state
- `name`: trimmed; empty/whitespace → 400 `NAME_REQUIRED`; > 100 UTF-16 code units → 400 `NAME_TOO_LONG`; duplicates **allowed**
- `emoji`: trimmed; empty/whitespace → `null`; > 16 UTF-16 code units → 400 `EMOJI_TOO_LONG`; wire value is `null` or non-empty string, **never** `""` — pinned by API test
- `timezone` validated per AC 1.1.9
**And** `GET /api/habits?timezone=` returns 200 with all habits **including archived**, ordered by `id`, each with freshly recomputed streak

### AC 1.1.6 — Check-in end-to-end
**Given** a habit with no Completion for today
**When** `POST /api/habits/:id/checkins` receives `{ date, timezone }` where `date` is today in that timezone
**Then**:
- Returns 200 with full updated `HabitRow` with `streak: { state: 'active', length: n+1-or-1 }` recomputed from all stored dates
- `completedToday` equals the stored date
- Completion stamped with exactly the request's `date` (write-time stamping); a later GET with a different timezone never reinterprets it — **pinned by NYC→Tokyo travel test**

### AC 1.1.7 — Same-day idempotency as a storage guarantee
**Given** a habit already checked in for a Local Date
**When** a duplicate `POST …/checkins` arrives for the same date
**Then**:
- `INSERT OR IGNORE` against `UNIQUE(habit_id, local_date)` — no-op at storage layer
- Response is 200 with **unchanged streak**; exactly **one** completion row exists
- SM-2 smoke as a permanent API test: create → check in → streak 1 → duplicate check-in → still 1

### AC 1.1.8 — Undo by explicit date
**Given** a habit with a Completion for date D (today or yesterday in request timezone)
**When** `DELETE /api/habits/:id/checkins/D?timezone=` arrives
**Then**:
- Returns 200 with HabitRow recomputed from remaining Completions
- Undo of today falls back to At Risk (if yesterday completed), else Broken or Not Started — run ending yesterday **never damaged**
- Undo-after-midnight deletes the pre-midnight date — **pinned by test**: complete 23:50, clock → 00:10, DELETE carries pre-midnight date → correct fallback
- Deleting an absent in-window Completion → 200 no-op returning current HabitRow (no 404)

### AC 1.1.9 — Two-date window and timezone validation
**Given** any checkin write (POST or DELETE)
**When** the target date is after today or two-plus days before today (evaluated in request's IANA Timezone at server's Reference Time)
**Then**:
- 400 `DATE_OUT_OF_WINDOW`; nothing written
- Yesterday-dated request **accepted** (near-midnight race window)
- Both endpoints (POST + DELETE) validated by the **same** shared functions — no duplicated logic
**And** any request whose `timezone` is missing or not in `Intl.supportedValuesOf('timeZone')`:
- 400 `INVALID_TIMEZONE`
- Deprecated aliases like `US/Pacific` **rejected** — canonical accepted / alias rejected **pinned by unit test**
- No timezone or date input ever produces 5xx

### AC 1.1.10 — Total error contract
**Given** any non-2xx outcome on `/api/*`
**When** the response is produced
**Then**:
- One terminal error middleware emits `{ error: { code, message } }` — **total** over all routes including body-parse failures and unmatched paths
- Fixed code set: `INVALID_TIMEZONE`, `INVALID_DATE`, `DATE_OUT_OF_WINDOW`, `NAME_REQUIRED`, `NAME_TOO_LONG`, `EMOJI_TOO_LONG`, `HABIT_NOT_FOUND`, `INVALID_BODY`, `NOT_FOUND`, `INTERNAL`
- Messages are human-actionable
- **Validation precedence** (pinned by one shared supertest run against both route families):
  1. id grammar `^[1-9][0-9]*$`, else 404 `HABIT_NOT_FOUND`
  2. timezone validation → 400 `INVALID_TIMEZONE`
  3. date format (`YYYY-MM-DD` grammar + real date check) → 400 `INVALID_DATE`
  4. date window → 400 `DATE_OUT_OF_WINDOW`
  5. habit existence → 404 `HABIT_NOT_FOUND`
- `INVALID_DATE` = fails `^\d{4}-\d{2}-\d{2}$` **or** is not a real calendar date (e.g., 2026-02-30)
- `INVALID_BODY` for unparseable/non-object request bodies
- `NOT_FOUND` for unmatched paths
- `INTERNAL` for genuine 500 faults only; never for user input

### AC 1.1.11 — Injected clock, single read per request
**Given** the Express app factory under supertest with `:memory:` SQLite and an injected fake clock
**When** a request executes
**Then**:
- Clock constructed **once** at composition root (`api/src/index.ts`) — type `() => Date`
- Read **exactly once** at route entry; that single `now` feeds window validation and every `computeStreak` call in the request
- **Pinned by fake-clock test that ticks per read** — if the clock is read more than once, the test detects it
- Midnight transitions materialize purely on read (Active at 23:59 → At Risk on 00:01 read) — no scheduler, timer, or cache
- Streak **never** stored, cached, or incremented

## Tasks / Subtasks

### Task 1: Monorepo scaffold and TypeScript configuration (AC 1.1.1)
- [x] 1.1 Create root `package.json` with `"workspaces": ["api", "web"]` and root scripts: `dev` (concurrently runs api + vite), `build`, `start`, `test` (runs all workspaces)
- [x] 1.2 Create `api/package.json` with dependencies: `express@5.2`, `better-sqlite3@12.6`; devDependencies: `typescript@6.0`, `vitest@4.1`, `supertest` (pinned), `@types/better-sqlite3`, `@types/express`, `@types/supertest`; `"engines": { "node": ">=24" }`
- [x] 1.3 Create `web/package.json` with dependencies: `react@19.2`, `react-dom@19.2`; devDependencies: `typescript@6.0`, `vite@8.0`, `vitest@4.1`, `@vitejs/plugin-react`, `@testing-library/react` (pinned), `@testing-library/dom` (pinned), `jsdom`
- [x] 1.4 Create `api/tsconfig.json`: `"strict": true`, `"verbatimModuleSyntax": true`, `"module": "Node16"` or `"NodeNext"`, `"target": "ES2022"`, `"outDir": "dist"`
- [x] 1.5 Create `web/tsconfig.json`: `"strict": true`, `"verbatimModuleSyntax": true`, `"jsx": "react-jsx"`, paths: `"@contract": ["../api/src/http/contract.ts"]`
- [x] 1.6 Create `web/vite.config.ts`: `server.proxy: { '/api': 'http://localhost:3001' }`, `test.environment: 'jsdom'`, `resolve.alias: { '@contract': path.resolve('../api/src/http/contract.ts') }`
- [x] 1.7 Add `api/data/` to `.gitignore`
- [x] 1.8 Create minimal `web/index.html` and `web/src/main.tsx` (React 19 `createRoot`, renders `<App />`)
- [x] 1.9 Create minimal `web/src/App.tsx` (returns a placeholder div — no streak computation)
- [x] 1.10 Verify `npm test` runs both workspace suites (both can have zero tests at this point — just prove the harness works)

### Task 2: Wire contract types (AC 1.1.1, 1.1.5, 1.1.10)
- [x] 2.1 Create `api/src/http/contract.ts` declaring and exporting:
  - `type StreakState = 'active' | 'at-risk' | 'broken' | 'not-started'`
  - `interface HabitRow { id: number; name: string; emoji: string | null; archived: boolean; completedToday: string | null; streak: { state: StreakState; length: number } }`
  - `type ErrorCode` union of all 10 fixed codes
  - Route table constants (methods + paths) so `web/` can import them type-only
- [x] 2.2 Confirm a value import of `@contract` in `web/` fails the TypeScript build (must use `import type`)

### Task 3: Domain dates module (AC 1.1.3, 1.1.4)
- [x] 3.1 Create `api/src/domain/dates.ts` with:
  - `localDateFromInstant(now: Date, timezone: string): string` — returns `YYYY-MM-DD` in the given timezone using `Intl.DateTimeFormat` with explicit `timeZone`; **no** `toISOString()`, `getUTC*`, or locale-defaulting APIs
  - `yesterdayLocalDate(today: string): string` — pure calendar arithmetic on `YYYY-MM-DD`, never seconds (`today - 86400s`)
  - `isConsecutive(a: string, b: string): boolean` — returns true if `b` is exactly one calendar day after `a` (used in streak run computation)
  - `isValidIANATimezone(tz: string): boolean` — uses `Intl.supportedValuesOf('timeZone')` for canonical-only validation
- [x] 3.2 No imports from `express`, `better-sqlite3`, or `process.env` in this module

### Task 4: Domain streak module (AC 1.1.3)
- [x] 4.1 Create `api/src/domain/streak.ts` with:
  - `computeStreak(completionDates: string[], timezone: string, now: Date): { state: StreakState; length: number }`
  - Input contract: `completionDates` is **strictly ascending** and **duplicate-free** (repository owns this guarantee; behavior on unsorted/duplicate input is out-of-contract)
  - Evaluation order enforced: Active → At Risk → Broken → Not Started
  - Use `dates.ts` helpers for all date arithmetic — no inline `Intl` or arithmetic
  - No imports from any shell (express, better-sqlite3, process.env, clock)
  - No argless `new Date()` or `Date.now()`

### Task 5: Domain test matrix (AC 1.1.4) — P0 priority
- [x] 5.1 Create `api/src/domain/streak.test.ts` with ≥18 plain-data Vitest cases:
  - Each case provides literal `completionDates: string[]`, `timezone: string`, `now: Date`, and expected `{ state, length }`
  - Cover all ~20 edge cases from AC 1.1.4 (see list above)
  - No mocks, no test setup beyond importing `computeStreak` — pure function tests
  - Use real DST dates: `America/New_York` 2026-03-08 (spring-forward) and 2026-11-01 (fall-back) for R2 mitigation
- [x] 5.2 Create `api/src/domain/dates.test.ts` pinning:
  - `isValidIANATimezone('America/New_York')` → true; `isValidIANATimezone('US/Pacific')` → false (alias rejected)
  - `localDateFromInstant` at a simulated 23:59 in a non-UTC zone returns that zone's date, not UTC's
  - `yesterdayLocalDate` across month/year/leap boundaries

### Task 6: SQLite db module (AC 1.1.2)
- [x] 6.1 Create `api/src/db/schema.ts`:
  - Exports `initDb(dbPath: string): Database` (better-sqlite3 `Database`)
  - Creates `data/` dir if `dbPath` is not `:memory:`
  - Runs idempotent DDL for `habits` and `completions` tables
  - Sets `PRAGMA foreign_keys = ON`
  - `dbPath` defaults to `path.join(import.meta.dirname, '../../data/habits.db')` (anchored to api package dir)
  - `HABITS_DB_PATH` env var overrides the default
- [x] 6.2 Create `api/src/db/repository.ts` with prepared statements (synchronous better-sqlite3):
  - `createHabit(name, emoji): HabitRow` (returns full row including streak in Not Started state — needs timezone and clock; pass them in)
  - `getHabits(timezone, now): HabitRow[]` — `SELECT` all habits ordered by `id ASC`, recompute streak for each; **ORDER BY local_date ASC** on completions query
  - `getHabit(id, timezone, now): HabitRow | undefined`
  - `addCompletion(habitId, localDate): void` — `INSERT OR IGNORE INTO completions`
  - `removeCompletion(habitId, localDate): void` — `DELETE FROM completions`
  - `getCompletionDates(habitId): string[]` — **must** end `ORDER BY local_date ASC`
  - No HTTP, no clock reads — accept `timezone` and `now` as parameters
- [x] 6.3 Write one test pinning `ORDER BY local_date ASC`: insert completions out-of-order, call `getCompletionDates`, assert strictly ascending result

### Task 7: HTTP validation functions (AC 1.1.9, 1.1.10)
- [x] 7.1 Create `api/src/http/validation.ts` with single functions imported by every route:
  - `validateTimezone(tz: unknown): string` — throws `AppError('INVALID_TIMEZONE')` if missing or not in `Intl.supportedValuesOf('timeZone')`
  - `validateDate(d: unknown): string` — throws `AppError('INVALID_DATE')` if fails `^\d{4}-\d{2}-\d{2}$` **or** is not a real calendar date
  - `validateDateWindow(localDate: string, timezone: string, now: Date): void` — throws `AppError('DATE_OUT_OF_WINDOW')` if not today or yesterday in that timezone at that `now`
  - `validateId(raw: string): number` — throws 404 `HABIT_NOT_FOUND` if `!/^[1-9][0-9]*$/.test(raw)`
  - `AppError` class with `code: ErrorCode` and `statusCode: number`
- [x] 7.2 **Same** functions used for both POST and DELETE checkins — no duplicated validation logic

### Task 8: Express app factory (AC 1.1.10, 1.1.11)
- [x] 8.1 Create `api/src/http/app.ts` exporting `createApp(db: Database, clock: () => Date): Express`:
  - Accepts injected `db` and `clock` — never reads `Date.now()` or `new Date()` directly
  - Mounts `express.json()` — its parse failures surface as `INVALID_BODY`
  - Mounts all 5 routes (see Task 9 and 10)
  - Terminal error middleware: converts `AppError` to `{ error: { code, message } }`, maps 5xx-causing errors to `INTERNAL`, **never** leaks stack traces to the client
  - Catch-all 404 handler: `{ error: { code: 'NOT_FOUND', message: '...' } }`
  - **No request logging** (NFR-3); **no CORS middleware** (AD-14)

### Task 9: Habits routes (AC 1.1.5)
- [x] 9.1 Create `api/src/http/routes/habits.ts`:
  - `GET /api/habits?timezone=` — validate timezone, read clock once (`const now = clock()`), return `repository.getHabits(timezone, now)` as `HabitRow[]`
  - `POST /api/habits` — validate body, read clock once, create habit, return `HabitRow`; validate: `timezone`, `name` (trim, NOT_EMPTY, ≤100 UTF-16), `emoji` (trim, ≤16 UTF-16, canonicalize to null)
  - No SQL in route files — delegate to repository
  - All successes return 200 (no 201)

### Task 10: Checkins routes (AC 1.1.6, 1.1.7, 1.1.8, 1.1.9)
- [x] 10.1 Create `api/src/http/routes/checkins.ts`:
  - `POST /api/habits/:id/checkins` body: `{ date, timezone }` — read clock once (`const now = clock()`), validate id grammar, validate timezone, validate date format, validate date window, verify habit exists, `INSERT OR IGNORE` completion, recompute HabitRow, return 200
  - `DELETE /api/habits/:id/checkins/:date?timezone=` — read clock once, validate id, validate timezone, validate date format, validate date window, delete completion (no-op if absent), recompute HabitRow, return 200
  - **Validation precedence respected** in both routes (see AC 1.1.10 order)
  - `completedToday` field in returned HabitRow = the `local_date` of the completion that makes state active (evaluated in request timezone at the single pinned `now`), else `null`

### Task 11: Composition root (AC 1.1.11)
- [x] 11.1 Create `api/src/index.ts`:
  - Constructs real clock: `const clock = () => new Date()`
  - Constructs db: `const db = initDb(process.env.HABITS_DB_PATH ?? defaultPath)`
  - Constructs app: `const app = createApp(db, clock)`
  - Listens on `process.env.PORT ?? 3001`
  - Error logging to **stderr only** — no request logging (NFR-3)

### Task 12: API integration tests (AC 1.1.2 through 1.1.11) — P0 priority
- [x] 12.1 Create `api/src/http/routes.test.ts` (or `api/test/api.test.ts`):
  - **Test harness pattern**: `createApp(new Database(':memory:'), fakeClock)` with supertest — no disk, no real clock
  - Fake clock: `let now = new Date(...); const clock = () => now;` — call `now = new Date(...)` between requests to simulate time passing
  - Cover all P0 API tests from test-design (1.1-API-001 through 1.1-API-012):
    - 1.1-API-001: POST check-in today → 200 `active` n+1/1, `completedToday` = stored date
    - 1.1-API-002: Shared window test (POST + DELETE): today OK, yesterday OK, tomorrow → 400 `DATE_OUT_OF_WINDOW`, 2 days past → 400
    - 1.1-API-003: Near-midnight race: clock at 00:00:01, yesterday-dated POST accepted
    - 1.1-API-004: Duplicate POST same (habit, date) → 200, streak unchanged, exactly one row (SM-2)
    - 1.1-API-005: Undo-after-midnight: complete 23:50, advance clock to 00:10, DELETE pre-midnight date → 200 correct fallback
    - 1.1-API-006: DELETE absent in-window completion → 200 no-op
    - 1.1-API-007: Travel test: NYC-dated check-in; GET with `Asia/Tokyo` tz → stored date never reinterpreted
    - 1.1-API-008: Timezone rejection on every route: missing/garbage/alias → 400 `INVALID_TIMEZONE`; no 5xx
    - 1.1-API-009: Error contract precedence run (both route families); `INVALID_BODY`, `NOT_FOUND` envelopes total
    - 1.1-API-010: Fake clock ticks per read — clock read exactly once per request (use tick counter)
    - 1.1-API-011: Midnight materializes on read: check in at T, advance clock → GET `at-risk` same length; again → `broken` 0
    - 1.1-API-012: Repository ORDER BY pin: insert dates out-of-order, completion-dates returns ascending
    - 1.1-API-013: Create/list: name trim, NAME_REQUIRED/NAME_TOO_LONG at 100/101 boundary, duplicates allowed; emoji `""` → `null`, >16 units → EMOJI_TOO_LONG; GET all incl. archived, ordered by id
    - 1.1-API-014: INVALID_DATE: bad grammar and impossible dates (2026-02-30) → 400, checked before window
    - 1.1-API-015: New habit → Not Started row; idempotent bootstrap; PRAGMA foreign_keys ON; CASCADE delete

### Review Findings

_Code review 2026-07-06 (parallel adversarial: Blind Hunter + Edge Case Hunter + Acceptance Auditor). Triage: 1 decision-needed, 3 patch, 1 defer, 11 dismissed._

- [ ] [Review][Patch] (resolved decision → option 1: ignore future dates in the domain) Future-dated completion collapses an active streak to `broken`, and `completedToday` then contradicts `streak.state` — `computeStreak` (api/src/domain/streak.ts:16) keys state off `last = completionDates[len-1]` (the max date). A completion legitimately written as "today" in a timezone *ahead* of the read timezone (cross-timezone / date-line travel) is a future date relative to the read's `today`, so `last !== today && last !== yesterday` → `{state:'broken', length:0}`, discarding a real run that ends today. Meanwhile `buildHabitRow` (api/src/db/repository.ts:21) computes `completedToday = completionDates.includes(today)` independently, so the payload can report `completedToday: <today>` while `streak.state: 'broken'` — an internally inconsistent contract. Verified empirically: `computeStreak(['2026-07-04','2026-07-05','2026-07-06'],'America/Los_Angeles', 2026-07-05T15:00Z) → {broken,0}` though 07-05 and 07-04 are both completed. Travel test 1.1-API-007 covers only the *ahead* stored-date direction, so this path is untested. Needs a product call on cross-timezone / future-date semantics.
- [ ] [Review][Patch] Oversized / non-SyntaxError body-parser failures return `500 INTERNAL` instead of a 4xx envelope [api/src/http/app.ts:40] — `express.json()` (default 100kb) raises `PayloadTooLargeError` (status 413), not a `SyntaxError`; the terminal middleware only maps `SyntaxError && status===400`, so a >100kb body falls through to 500 and is logged as an internal error. Fix: map errors carrying a numeric `status`/`statusCode` to that status with a client-error envelope.
- [ ] [Review][Patch] Non-string `emoji` is silently coerced to `null` (200) instead of rejected [api/src/http/routes/habits.ts:41] — `{emoji: 42}` → `typeof rawEmoji === 'string' ? … : ''` → `null`, dropping the field with no error (name has the same coercion but empty→`NAME_REQUIRED` still rejects; emoji has no backstop). 1.1-API-013 covers `""` and `>16 units` but not wrong-typed emoji. Fix: reject non-string emoji with `400 INVALID_EMOJI`, consistent with the narrow-via-validation convention.
- [ ] [Review][Patch] `isConsecutive` is exported and unit-tested but unused; the shipping streak run duplicates its logic inline [api/src/domain/dates.ts:25] — `consecutiveRunEndingAt` (streak.ts:38) steps back via `yesterdayLocalDate` directly, so the tested function is not the code that runs, giving false coverage confidence. Fix: use `isConsecutive` in the run computation, or remove the unused export.
- [x] [Review][Defer] SPA fallback serves `index.html` (200) for missing hashed assets, masking 404s [api/src/http/app.ts:19] — deferred, standard SPA tradeoff, production-static path only.

## Dev Notes

### Architecture Overview (must follow exactly)

This story implements the complete architecture spine (AD-1 through AD-17). Every decision below is **final and non-negotiable** — do not revisit.

**Paradigm: Functional core / imperative shell**
```
web/ (rendering shell) → HTTP /api/* → api/src/http/ (routes + validation)
                                                ↕
                              api/src/domain/ (pure core: streak.ts, dates.ts)
                                                ↕
                                api/src/db/ (repository, all SQL)
```
`api/src/domain/` has **no outward arrows**. `web/` has **no second edge** (only HTTP).

### Project Structure (required layout)
```
bmad-habit-demo/
  package.json            # workspaces: ["api", "web"], root scripts
  api/
    src/
      domain/             # streak.ts, dates.ts — NO shell imports
        streak.test.ts    # plain-data unit tests
        dates.test.ts
      db/                 # schema.ts, repository.ts — all SQL here
      http/               # app.ts (factory), validation.ts, contract.ts
        routes/           # habits.ts, checkins.ts
        routes.test.ts    # supertest API tests
      index.ts            # composition root (clock, db, listen)
    data/                 # habits.db (gitignored)
  web/
    src/
      api/                # fetch client (future stories); todayLocalDate helper
      components/         # (future stories)
      App.tsx             # minimal for Story 1.1
    index.html
    vite.config.ts
```

### Forbidden Patterns (will cause test or build failure)

| Forbidden | Where | Reason |
|---|---|---|
| `new Date()` (argless) | `api/src/domain/` | breaks determinism; injected clock only |
| `Date.now()` | `api/src/domain/` | same |
| `Intl.XXX` without explicit `timeZone` | `api/src/domain/` | locale-defaulting breaks correctness |
| `import from 'express'` | `api/src/domain/` | domain must be a pure core |
| `import from 'better-sqlite3'` | `api/src/domain/` | same |
| `process.env` reads | `api/src/domain/` | same |
| Any date library (luxon, date-fns, moment, dayjs) | either workspace | AD-11; future Temporal swap touches only dates.ts |
| `toISOString()`, `getUTC*` | `web/` | UTC-derived dates credit wrong day near midnight |
| HTTP 201 or 204 | any route | all successes are 200 per AD-16 |
| Stored/cached streak | any layer | AD-4; recompute on every read/write |
| `new Database(path)` in route files | `api/src/http/` | db created at composition root only |
| `new Date()` in route files | `api/src/http/` | clock read once at route entry from injected `clock()` |
| CORS middleware | `api/src/http/app.ts` | AD-14; one origin |
| Request logging | anywhere | NFR-3 |

### Clock Injection Pattern (AD-3, AC 1.1.11)

```typescript
// api/src/index.ts — composition root
const clock: () => Date = () => new Date();
const app = createApp(db, clock);

// api/src/http/app.ts — app factory
export function createApp(db: Database, clock: () => Date): Express { ... }

// api/src/http/routes/checkins.ts — route entry reads clock ONCE
router.post('/:id/checkins', (req, res, next) => {
  const now = clock(); // ← read exactly once here
  // now feeds: validateDateWindow(date, timezone, now) AND computeStreak(..., now)
});

// API tests — fake clock
let now = new Date('2026-07-05T22:00:00.000-04:00'); // New York evening
const clock = () => now;
const app = createApp(new Database(':memory:'), clock);
// Advance time: now = new Date('2026-07-06T00:01:00.000-04:00');
```

**Tick-counter test** (pinning single read):
```typescript
let readCount = 0;
const ticking = () => { readCount++; return new Date(); };
// After one request: assert(readCount === 1)
```

### Wire Contract (AD-8) — Exact Shape

```typescript
// api/src/http/contract.ts
type StreakState = 'active' | 'at-risk' | 'broken' | 'not-started';
interface HabitRow {
  id: number;
  name: string;
  emoji: string | null;    // null when no emoji — never ""
  archived: boolean;
  completedToday: string | null;  // YYYY-MM-DD of active completion, else null
  streak: { state: StreakState; length: number };
}
```

- `completedToday` is the `local_date` value that makes the streak `active` (evaluated in request timezone at the single `now`); it equals the stored `local_date` of that completion — **not** a re-derived date. This is what makes undo-after-midnight correct: the client sends `DELETE` with exactly this value.
- Broken and Not Started → `streak.length = 0`, `completedToday = null`
- Archived habits are included in `GET /api/habits` — display exclusion is the client's job

### SQL Conventions (AD-12)

```sql
-- habits table
CREATE TABLE IF NOT EXISTS habits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  emoji TEXT,                          -- NULL when no emoji
  archived INTEGER NOT NULL DEFAULT 0  -- 0=false, 1=true (SQLite has no BOOLEAN)
);

-- completions table
CREATE TABLE IF NOT EXISTS completions (
  habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  local_date TEXT NOT NULL,            -- YYYY-MM-DD only, no timestamps
  UNIQUE(habit_id, local_date)
);
PRAGMA foreign_keys = ON;

-- ALWAYS end completions query with ORDER BY local_date ASC
SELECT local_date FROM completions WHERE habit_id = ? ORDER BY local_date ASC;

-- Idempotent check-in
INSERT OR IGNORE INTO completions (habit_id, local_date) VALUES (?, ?);
```

### Error Contract Validation Precedence (AD-9) — Exact Order

For every `/api/habits/:id/checkins` request, validation fires in this exact order:

1. **Id grammar** — `^[1-9][0-9]*$` on `:id` param → 404 `HABIT_NOT_FOUND` (not 400)
2. **Timezone** — present + in `Intl.supportedValuesOf('timeZone')` → 400 `INVALID_TIMEZONE`
3. **Date format** — `^\d{4}-\d{2}-\d{2}$` + real calendar date → 400 `INVALID_DATE`
4. **Date window** — today or yesterday in tz at `now` → 400 `DATE_OUT_OF_WINDOW`
5. **Habit existence** — `SELECT id FROM habits WHERE id = ?` → 404 `HABIT_NOT_FOUND`

This precedence applies **identically** to POST and DELETE checkins routes (same validation functions).

### Timezone Validation Implementation (AD-7)

```typescript
// In api/src/http/validation.ts (or api/src/domain/dates.ts)
const VALID_TIMEZONES = new Set(Intl.supportedValuesOf('timeZone'));
function isValidIANATimezone(tz: string): boolean {
  return VALID_TIMEZONES.has(tz);
}
// 'America/New_York' → true
// 'US/Pacific' → false  (deprecated alias — rejected)
// 'Not/AZone' → false
```

### IANA Date Arithmetic (AD-11) — Key Implementation Notes

```typescript
// In api/src/domain/dates.ts
function localDateFromInstant(now: Date, timezone: string): string {
  // Use Intl.DateTimeFormat — explicit timeZone always
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric', month: '2-digit', day: '2-digit'
  });
  return formatter.format(now); // returns YYYY-MM-DD in that timezone
  // NEVER: now.toISOString().slice(0,10) — this is UTC, wrong near midnight
}

function yesterdayLocalDate(today: string): string {
  // Calendar arithmetic on YYYY-MM-DD — never today - 86400 seconds
  const [y, m, d] = today.split('-').map(Number);
  const date = new Date(y, m - 1, d); // local JS Date for arithmetic only
  date.setDate(date.getDate() - 1);
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
```

**Why no `toISOString()`**: At 23:59 in New York (UTC-4), `new Date().toISOString()` returns the **next calendar day** in UTC — crediting the wrong day. The `Intl.DateTimeFormat` approach uses the explicit `timezone` to get the calendar day the user experienced.

### TypeScript Strict Config Requirements (AD-13)

```json
// api/tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "verbatimModuleSyntax": true,
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "target": "ES2022"
  }
}

// web/tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "verbatimModuleSyntax": true,
    "jsx": "react-jsx",
    "paths": {
      "@contract": ["../api/src/http/contract.ts"]
    }
  }
}
```

`verbatimModuleSyntax` means: `import type { HabitRow } from '@contract'` ✅, `import { HabitRow } from '@contract'` ❌ (build fail). This is the architecture's compile-time guarantee that no runtime value crosses the workspace boundary.

### Input Limits (AD-15)

| Field | Rule | Error |
|---|---|---|
| `name` | Required; trimmed; 1–100 UTF-16 code units | `NAME_REQUIRED` / `NAME_TOO_LONG` |
| `emoji` | Optional; trimmed; ≤ 16 UTF-16 code units; empty/whitespace → SQL NULL | `EMOJI_TOO_LONG` |

**UTF-16 code units**: use `str.length` in JS (counts UTF-16 code units, not grapheme clusters). This is correct per AD-15.

**Emoji wire value**: never `""`. An emoji cleared or never set → `null` on the wire. Pin with: `POST` with `emoji: ""` → returned `HabitRow.emoji === null`.

### Minimal Web Scaffold for Story 1.1

Story 1.1's web deliverable is intentionally minimal — just enough to prove the monorepo and TypeScript setup work. Do not implement any UI features. Later stories (1.2–1.4) build the actual UI.

```tsx
// web/src/App.tsx — Story 1.1 placeholder only
import React from 'react';
export default function App() {
  return <div>bmad-habit-demo</div>;
}
```

The web tests for Story 1.1 are limited to:
- Confirming `npm test` runs the web Vitest suite
- Optionally: a smoke test that `<App />` renders without crashing

### Testing Standards (from test-design-epic-1.md)

**Domain tests (pure unit):**
```typescript
import { describe, it, expect } from 'vitest';
import { computeStreak } from './streak.js';

describe('computeStreak', () => {
  it('missed-day reset: Broken 0', () => {
    const now = new Date('2026-07-05T10:00:00Z'); // Sunday
    const timezone = 'America/New_York';
    // Last completion was Friday (two days ago) — Saturday missed
    const result = computeStreak(['2026-07-03'], timezone, now);
    expect(result).toEqual({ state: 'broken', length: 0 });
  });
});
```

**API tests (supertest + :memory: + fake clock):**
```typescript
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import Database from 'better-sqlite3';
import { createApp } from '../http/app.js';
import { initDb } from '../db/schema.js';

describe('checkins routes', () => {
  it('POST check-in today → 200 active', async () => {
    let now = new Date('2026-07-05T22:00:00.000-04:00'); // Sunday 10pm NY
    const db = initDb(':memory:');
    const app = createApp(db, () => now);
    // create habit first, then check in
    const res = await request(app)
      .post('/api/habits/1/checkins')
      .send({ date: '2026-07-05', timezone: 'America/New_York' });
    expect(res.status).toBe(200);
    expect(res.body.streak.state).toBe('active');
    expect(res.body.streak.length).toBe(1);
  });
});
```

**Key test rule**: No test may touch the real clock (`new Date()` without injection), the real filesystem (use `:memory:`), or the real network.

### DST Test Dates (use these specific dates for R2 mitigation)

- **Spring-forward**: `America/New_York`, date `2026-03-08` (23-hour day, clocks skip from 2am to 3am)
- **Fall-back**: `America/New_York`, date `2026-11-01` (25-hour day, clocks repeat 1am-2am)
- Completions on `2026-03-07` and `2026-03-08` must yield a run of 2 (consecutive calendar days despite 23h)
- Completions on `2026-10-31` and `2026-11-01` must yield a run of 2 (consecutive despite 25h)

### Deployment Pattern (AD-14)

```javascript
// Root package.json scripts
{
  "scripts": {
    "dev": "concurrently \"npm run dev --workspace=api\" \"npm run dev --workspace=web\"",
    "build": "npm run build --workspace=web",
    "start": "npm run start --workspace=api",  // Express serves web/dist + /api
    "test": "npm test --workspaces --if-present"
  }
}
```

In prod (`npm start`): Express serves `web/dist` as static files **and** handles `/api/*` routes. No CORS needed — same origin.

### Project Structure Notes

- **Do not add** a third workspace (e.g., `shared/`, `packages/`) — AD-1 forbids it for MVP
- **Do not add** a router library to `web/` — one screen, no routes needed until future stories
- **Do not add** Axios, SWR, React Query to `web/` — one fetch client in `web/src/api/` (future stories)
- `api/data/habits.db` path must be resolved from `api/` package directory, not `process.cwd()`, so `npm start` works from the repo root
- All `import` statements in `api/` should use `.js` extensions (Node ESM resolution)

### References

- Architecture: `_bmad-output/planning-artifacts/architecture/architecture-bmad-habit-demo-2026-07-05/ARCHITECTURE-SPINE.md` (AD-1 through AD-17)
- PRD: `_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md` (FR-7 to FR-22, NFR-5)
- PRD Addendum: `_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/addendum.md` (~20 edge-case matrix)
- Epics: `_bmad-output/planning-artifacts/epics.md` (Story 1.1 ACs, stack table)
- Test Design: `_bmad-output/test-artifacts/test-design-epic-1.md` (P0 scenarios 1.1-UNIT-001..015, 1.1-API-001..015; risk register R1–R5)

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6 (bmad-create-story workflow, 2026-07-05)

### Debug Log References

### Completion Notes List

Ultimate context engine analysis completed — comprehensive developer guide created. This story is Story 1.1, first in Epic 1; epic status updated to in-progress in sprint-status.yaml.

**Implementation complete (2026-07-05):**

- All 67 API tests and 1 web test pass (68 total). All ACs satisfied and verified.
- **UTC timezone quirk (V8/ICU)**: Node 25 / ICU 77.1 omits `UTC` from `Intl.supportedValuesOf('timeZone')` despite `UTC` being a canonical IANA Zone entry (not a deprecated alias). Fixed with `new Set([...supportedValuesOf('timeZone'), 'UTC'])` and documented inline. Tests use `UTC` intentionally to pin this behavior.
- **`validateId` accepts `unknown`**: `@types/express@5.x` types `req.params` values as `string | string[]`; making `validateId` accept `unknown` (consistent with all other validators) fixes the TypeScript strict-mode type error caught by `tsc --noEmit`.
- **`@types/react` required**: `react@19.2.0` ships no bundled `.d.ts` files; `@types/react@^19.0.0` and `@types/react-dom@^19.0.0` added as web devDependencies.
- **`verbatimModuleSyntax` verified**: `import { HabitRow } from '@contract'` (type used without `import type`) produces TS1484 — confirmed by temp-file test, then reverted.
- **`express.static` + SPA fallback**: `createApp` accepts optional `staticDir?: string`; when supplied, serves `web/dist` static files and returns `index.html` for all non-API GET routes. `api/src/index.ts` passes `web/dist` resolved relative to the compiled `dist/` output directory. Live-tested: `GET /` → 200 HTML, `GET /api/habits?timezone=UTC` → 200 JSON, from one Express origin.
- **Vitest `dist/` exclusion**: after `tsc` builds `api/dist/`, vitest picked up compiled `*.test.js` files in `dist/`. Added `api/vitest.config.ts` to exclude `dist/**`.
- **Validation precedence pinned**: added 3-test describe block `1.1-API-009b` walking the full id→tz→date→window→existence chain for both POST and DELETE, including window-before-existence (out-of-window date + nonexistent habit → `DATE_OUT_OF_WINDOW`).

### File List

**New files created:**
- `package.json` (root)
- `.gitignore` (updated — added `api/data/`, `api/dist/`, `web/dist/`)
- `api/package.json`
- `api/tsconfig.json`
- `api/vitest.config.ts`
- `api/src/index.ts`
- `api/src/domain/dates.ts`
- `api/src/domain/dates.test.ts`
- `api/src/domain/streak.ts`
- `api/src/domain/streak.test.ts`
- `api/src/db/schema.ts`
- `api/src/db/repository.ts`
- `api/src/http/contract.ts`
- `api/src/http/validation.ts`
- `api/src/http/app.ts`
- `api/src/http/routes/habits.ts`
- `api/src/http/routes/checkins.ts`
- `api/src/http/routes.test.ts`
- `web/package.json`
- `web/tsconfig.json`
- `web/vite.config.ts`
- `web/index.html`
- `web/src/main.tsx`
- `web/src/App.tsx`
- `web/src/App.test.tsx`

**Modified files:**
- `_bmad-output/implementation-artifacts/1-1-streak-core-vertical-slice-with-project-scaffold.md` (this file — frontmatter, task checkboxes, status, dev record, file list, change log)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (story status updates)

## Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2026-07-05 | 1.0 | Story implementation complete — all 67 API tests + 1 web test passing; TypeScript strict + verbatimModuleSyntax clean; build + static serving verified; status → review | claude-sonnet-4-6 |
