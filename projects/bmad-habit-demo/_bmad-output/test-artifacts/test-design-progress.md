---
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-07-05'
inputDocuments:
  - _bmad-output/planning-artifacts/epics.md
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md (SM/OQ sections + FRs via epics inventory)
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/addendum.md
  - _bmad-output/planning-artifacts/architecture/architecture-bmad-habit-demo-2026-07-05/ARCHITECTURE-SPINE.md
  - _bmad/tea/config.yaml
  - knowledge/risk-governance.md
  - knowledge/probability-impact.md
  - knowledge/test-levels-framework.md
  - knowledge/test-priorities-matrix.md
  - knowledge/nfr-criteria.md (principles section)
---

# Test Design Progress

## Step 1: Mode Detection

- **Mode:** Epic-Level (explicit user intent: "Epic-level test design for Epic 1 — the streaks vertical slice")
- **Prerequisites verified:**
  - Epic + stories: `_bmad-output/planning-artifacts/epics.md` (Epic 1, 4 stories)
  - Architecture context: `_bmad-output/planning-artifacts/architecture/` (ARCHITECTURE-SPINE.md, AD-1..15)
  - PRD context: `_bmad-output/planning-artifacts/prds/`
- **Run mode:** Fully autonomous — defaults/recommended options chosen at all decision points
- **Risk emphasis (stakeholder priorities):** timezone day-boundary correctness (IANA tz as explicit parameter), missed-day streak reset, same-day idempotency, DST transitions, client-clock-vs-server-clock
- **Architecture lever:** injectable clock for streak domain logic → exploit for deterministic unit tests

## Step 2: Context Loaded

- **Config:** playwright_utils=true, pactjs_utils=false, pact_mcp=none, browser_automation=auto, stack=auto, risk_threshold=p1, output=`_bmad-output/test-artifacts/test-design`
- **Stack detection:** greenfield — no `package.json`/code yet; architecture pins fullstack (React 19 + Vite/Vitest in `web/`, Express 5 + better-sqlite3 in `api/`, npm workspaces). Testing conventions pinned by SM-1: domain = plain-data Vitest unit tests; API = supertest vs app factory + `:memory:` SQLite + injected fake clock; web = @testing-library/react + jsdom.
- **Playwright utils note:** enabled in TEA config but NOT loaded — AD-1/AD-11/SM-1 pin the test stack to Vitest+supertest+RTL with no Playwright and no extra libraries in either workspace. Loading playwright-utils fragments would push stack-violating recommendations. Browser exploration skipped (no app exists yet).
- **Existing coverage:** none (greenfield). Known gaps = everything; the epic's ACs embed an explicit ~20-case domain test matrix (PRD addendum) to exploit.
- **Key testability facts:** `computeStreak(completionDates, timezone, now)` pure, clock injected at composition root and read once per request (AD-3); two-date write window (AD-6); tz validation via `Intl.supportedValuesOf` (AD-7); storage-level idempotency `UNIQUE(habit_id, local_date)` + `INSERT OR IGNORE` (AD-5); total error envelope with fixed code set + validation precedence (AD-9); accepted risk: client clock/tz trusted (PRD §11 / addendum row "Client clock skew").

## Step 3: Risk Assessment & NFR Planning

### Testability posture (context, epic-level)

Architecture is deliberately test-first: pure `computeStreak(dates, tz, now)` with injectable clock read once per request (AD-3), storage-level idempotency (AD-5), single validated mutation path (AD-12), total error envelope (AD-9), `:memory:` SQLite + app-factory supertest (SM-1). Controllability/observability/reliability all strong. One seam: the top failure mode (client-side wrong-day date) is invisible to server-side tests — requires web-side unit coverage of `todayLocalDate` (AD-17).

### Risk register (inherent risk, pre-mitigation; P×I per probability-impact.md)

| ID | Cat | Risk | P | I | Score | Action | Mitigation (planned evidence) | Owner |
|---|---|---|---|---|---|---|---|---|
| R1 | DATA | Wrong-day crediting at day boundary: client derives check-in date via UTC/locale API (`toISOString()`) or server evaluates today/yesterday in server locale instead of request IANA tz — near-midnight tap credits wrong calendar day; invisible to server-only tests | 3 | 3 | **9 BLOCK** | AD-17 pinned web unit test (near-midnight, non-UTC tz, injected now); domain matrix #1; AD-6 window API tests both endpoints; AD-7 explicit-tz-parameter tests | Story 1.1 + 1.3 dev |
| R2 | DATA | DST transitions break run continuity (23h/25h day treated as 0/2 days) if seconds arithmetic sneaks in (`now − 86400`) | 2 | 3 | **6 MITIGATE** | Domain matrix #2 spring-forward + #3 fall-back with fixed now/tz; AD-11 calendar-arithmetic-only in dates.ts; code fence: no date libs, no seconds math | Story 1.1 dev |
| R3 | BUS | Missed-day reset dishonest: off-by-one in Active→At Risk→Broken boundaries, or accidental grace day — breaks the product's honesty invariant (SM-C2) | 2 | 3 | **6 MITIGATE** | Domain matrix #13, #18, #19; state evaluation-order tests (Active→At Risk→Broken→Not Started); Broken=length 0 pinned | Story 1.1 dev |
| R4 | DATA | Same-day idempotency not a storage guarantee: UNIQUE/`INSERT OR IGNORE` missing or drifted → double-tap race writes 2 rows → duplicate dates violate computeStreak contract, streak inflates | 2 | 3 | **6 MITIGATE** | AC 1.1.7 API test (duplicate POST = 200, unchanged streak, exactly 1 row); repository `ORDER BY local_date ASC` pin; SM-2 smoke as API test | Story 1.1 dev |
| R5 | DATA | Undo deletes the wrong day: client re-derives "today" at deletion instead of sending `completedToday` verbatim → undo-after-midnight destroys yesterday's completion | 2 | 3 | **6 MITIGATE** | Web test: undo sends `completedToday` verbatim with a yesterday-dated value (AC 1.3.1); API matrix #6 undo-after-midnight; AD-6 DELETE window tests | Story 1.1 + 1.3 dev |
| R6 | TECH | Clock discipline erodes: ambient `new Date()` in domain, or clock read >1× per request → midnight-spanning request self-inconsistent; matrix becomes non-deterministic | 2 | 2 | 4 MONITOR | AC 1.1.11 fake-clock tick-per-read test; domain import fence (no clock/env imports); review greps for argless `new Date()`/`Date.now()` | Story 1.1 dev |
| R7 | TECH | Timezone validation drift: deprecated alias (`US/Pacific`) accepted, or invalid tz → 5xx; browser-vs-Node ICU skew rejects a legitimately detected zone | 2 | 2 | 4 MONITOR | AD-7 both-directions unit test (canonical accepted / alias rejected); API negative suite: invalid tz on every route → 400 INVALID_TIMEZONE, never 5xx; ICU skew = accepted risk (AD-7) surfaced as honest error-state | Story 1.1 dev |
| R8 | OPS | Error contract erosion: envelope not total (parse failures/unmatched routes leak), or 400-vs-404 precedence drifts between route families | 2 | 2 | 4 MONITOR | AC 1.1.10 shared supertest precedence run against both route families; INVALID_BODY and NOT_FOUND envelope tests | Story 1.1 dev |
| R9 | TECH | Scaffold misconfiguration (strict TS, verbatimModuleSyntax, @contract alias, workspace scripts) blocks or silently weakens every downstream suite | 2 | 2 | 4 MONITOR | AC 1.1.1 scaffold checks; root `npm test` runs both suites; type-only @contract import verified by build failure on value import | Story 1.1 dev |
| R10 | BUS | Client/server clock skew: client-computed date lands outside server window (client ahead across midnight → "future" 400; behind → absorbed by yesterday window) | 1 | 2 | 2 DOCUMENT | Design answer, not test answer: two-date window absorbs ±1 day; beyond = accepted trusted-client risk (PRD §11, addendum row 21). Window boundary pinned with fake server clock; write-failure UX keeps row pre-tap (AC 1.3.3) | — (accepted) |
| R11 | DATA | Travel reinterpretation: later read with different tz reinterprets stored local_date (structurally hard — no timestamps exist) | 1 | 3 | 3 DOCUMENT | Matrix #4 NYC→Tokyo write-time stamping test; schema has no timestamp columns (AD-5) | Story 1.1 dev |
| R12 | BUS | Archive/unarchive dishonesty: unarchive repairs a streak that should read Broken, or archive mutates completions | 1 | 3 | 3 DOCUMENT | Matrix #12; AC 1.2.7 honest-recompute test; `archived` never gates completion writes (AD-6) | Story 1.2 dev |
| R13 | PERF | NFR-1 miss: cold render >1s or recompute latency perceptible | 1 | 2 | 2 DOCUMENT | SM-3 manual smoke; recompute is microseconds on SQLite at single-user scale (addendum); no spinner/skeleton allowed so regression is visible | Story 1.4 dev |
| R14 | BUS | Accessibility floor miss: color-only state encoding, missing aria-pressed/aria-live, focus order broken (WCAG 2.2 AA) | 2 | 2 | 4 MONITOR | RTL tests: aria semantics, live-region announcements, grayscale-distinct glyph elements (ACs 1.3.6, 1.4.4, 1.4.6); manual contrast/grayscale audit vs DESIGN tokens | Story 1.3 + 1.4 dev |

SEC: no category entries — no auth, no accounts, single local user by design (PRD §5); input robustness is covered under R7/R8 (NFR-4).

**High-risk summary:** R1 (score 9) is the flagship risk and drives P0 coverage in BOTH workspaces. R2–R5 (score 6) are all DATA/BUS honesty risks on the streak core — all four are fully coverable as deterministic plain-data unit tests plus a thin API pin, because of the injectable clock. Nothing high-risk requires E2E/browser coverage; the risk mass sits in the domain and the two client date behaviors.

### NFR planning (thresholds + planned evidence; assessment deferred to nfr-assess)

| NFR | Category | Threshold | Status | Planned evidence |
|---|---|---|---|---|
| NFR-1 | Performance | Daily List renders ≤ 1s of app open, local machine | Known | SM-3 manual smoke on populated DB; direct render (no skeleton) makes regressions visible; optional computeStreak micro-bench |
| NFR-1b | Performance | "No perceptible latency" for recompute-on-read | **UNKNOWN — quantify** | Clarification item: propose pinning as computeStreak(3,650 dates) < 5 ms in a unit bench; else remains manual judgment |
| NFR-2 | Accessibility | WCAG 2.2 AA; never color-alone; 4-digit layout; contrast ≥ 4.5:1 text / ≥ 3:1 glyphs | Known | RTL structural tests (glyph+label per state, 4-digit fixture); manual grayscale + contrast audit vs DESIGN token values |
| NFR-3 | Privacy/local-first | Zero non-local network, zero telemetry, single DB file | Known | Code fence review: one fetch module, relative /api/* only; no CORS; stderr-only logging; grep for network calls in review |
| NFR-4 | Robustness | Malformed input → 400-class with actionable message; never 5xx | Known | API negative suite: invalid/alias tz, malformed/impossible dates, out-of-window, bad bodies, unknown routes — full envelope + code assertions |
| NFR-5 | Determinism/testability | Pure domain fn; injected clock; no ambient time; plain-data matrix | Known | The ~20-case matrix itself + fake-clock tick-per-read test + import-fence review |

Gate implication at design time: R1 mandates its pinned tests exist and pass before Story 1.1/1.3 merge (BLOCK until evidence). R2–R5 → CONCERNS until their matrix/API tests are green. No waivers requested; R10 skew + AD-7 ICU skew recorded as accepted risks (documented, not waived).

## Step 4: Coverage Plan & Execution Strategy

### Level ownership (no duplicate coverage)

- **UNIT (domain, `api/src/domain`)** — owns all streak math and calendar arithmetic. Plain-data Vitest, fixed `now` + `timezone`.
- **UNIT (web, `web/src/api`)** — owns `todayLocalDate(timezone, now?)` (AD-17), injected `now`.
- **API (supertest + `:memory:` SQLite + fake clock)** — owns window validation, tz validation, error contract, storage guarantees, wire contract. Never re-tests streak math beyond thin state pins.
- **COMPONENT (RTL + jsdom, mocked fetch)** — owns rendering, interaction, request bodies, a11y semantics. Never computes streaks.
- **MANUAL** — owns what jsdom can't see: SM-3 one-second legibility, real contrast/grayscale, reduced motion, touch targets.
- **E2E — none by design**: no browser automation in the pinned stack (AD-1/SM-1); risk mass doesn't justify adding one for MVP.

Defense-in-depth exception (justified per test-levels guard): R1 near-midnight appears at web-unit (client date), API (server window), and domain (consecutiveness) — each level catches a different wrong-day bug.

### Coverage matrix — Story 1.1 (streak vertical slice) — the risk core

| ID | Level | P | Scenario | Verifies | Risk |
|---|---|---|---|---|---|
| 1.1-UNIT-001 | Unit | P0 | Same instant → different Local Dates in Pacific/Auckland vs America/Los_Angeles; each honored | FR-12, AC 1.1.4 | R1 |
| 1.1-UNIT-002 | Unit | P0 | DST spring-forward day (23h) counts as one calendar day; run spanning it unbroken | FR-21 | R2 |
| 1.1-UNIT-003 | Unit | P0 | DST fall-back day (25h) counts as one calendar day; run unbroken | FR-21 | R2 |
| 1.1-UNIT-004 | Unit | P0 | Leap day Feb 28→29→Mar 1 consecutive | FR-21 | R2 |
| 1.1-UNIT-005 | Unit | P0 | Year boundary Dec 31→Jan 1 consecutive | FR-21 | R2 |
| 1.1-UNIT-006 | Unit | P0 | 23:59 + 00:01 completions = two consecutive days (calendar days, not 24h windows) | FR-21, matrix #20 | R1 |
| 1.1-UNIT-007 | Unit | P0 | Completions until two days ago → Broken, length 0 (missed-day reset; no partial credit) | FR-16 | R3 |
| 1.1-UNIT-008 | Unit | P0 | Never completed → Not Started length 0, not Broken | FR-17, matrix #13 | R3 |
| 1.1-UNIT-009 | Unit | P0 | Run ending today → Active, length = consecutive run ending today | FR-14 | R3 |
| 1.1-UNIT-010 | Unit | P0 | Run ending yesterday, none today → At Risk, length = run ending yesterday | FR-15 | R3 |
| 1.1-UNIT-011 | Unit | P0 | Same dates, now 23:59 → Active n; now 00:01 next day → At Risk n (same length, transition purely on read) | FR-19, matrix #18 | R3, R6 |
| 1.1-UNIT-012 | Unit | P0 | At Risk + one more midnight passes → Broken 0 on next read | FR-16/19, matrix #19 | R3 |
| 1.1-UNIT-013 | Unit | P0 | At Risk run n + today's date appended → Active n+1 | FR-15/18, matrix #16 | R3 |
| 1.1-UNIT-014 | Unit | P0 | Broken or Not Started + today appended → Active 1 | FR-16/17/18, matrix #17 | R3 |
| 1.1-UNIT-015 | Unit | P0 | Undo semantics: today's date removed → falls back to At Risk (yesterday present) / Broken / Not Started; run ending yesterday undamaged | FR-9, matrix #6 domain half | R5 |
| 1.1-UNIT-016 | Unit | P0 | Determinism pin: identical (dates, tz, now) → identical result across repeated calls | FR-11, NFR-5 | R6 |
| 1.1-UNIT-017 | Unit | P1 | Gap mid-history: only the run ending today/yesterday counts (older segments ignored) | FR-14/15 | R3 |
| 1.1-UNIT-018 | Unit | P1 | Long run (1,000+ consecutive dates): correct length; sanity duration | FR-14, NFR-1b | R13 |
| 1.1-UNIT-019 | Unit | P1 | dates.ts calendar helpers: yesterday across month/year/leap boundaries; local-date-from-instant with explicit tz | FR-12/21, AD-11 | R1, R2 |
| 1.1-UNIT-020 | Unit | P1 | Timezone validator both directions: canonical (America/Los_Angeles) accepted; alias (US/Pacific) rejected | FR-22, AD-7 | R7 |
| 1.1-API-001 | API | P0 | POST checkin today-dated → 200 full HabitRow, active n+1/1, completedToday = stored date | FR-7/18, AC 1.1.6 | R1 |
| 1.1-API-002 | API | P0 | Window (shared across POST + DELETE): today OK, yesterday OK, tomorrow → 400 DATE_OUT_OF_WINDOW, 2 days past → 400; evaluated in request tz at fake-clock Reference Time | FR-10, AC 1.1.9 | R1, R10 |
| 1.1-API-003 | API | P0 | Near-midnight race: fake clock 00:00:01, yesterday-dated POST accepted and credited to carried date | FR-7/10/13, matrix #1 | R1 |
| 1.1-API-004 | API | P0 | Duplicate POST same (habit, date) → 200, streak unchanged, exactly one row (SM-2 sequence as test) | FR-8, AC 1.1.7 | R4 |
| 1.1-API-005 | API | P0 | Undo-after-midnight: complete 23:50, fake clock → 00:10, DELETE carries pre-midnight date → 200, correct fallback state | FR-9, matrix #6 | R5 |
| 1.1-API-006 | API | P0 | DELETE absent in-window completion → 200 no-op current HabitRow | AD-6, AC 1.1.8 | R5 |
| 1.1-API-007 | API | P0 | Travel: check in NYC-dated; GET with Asia/Tokyo tz → stored local_date never reinterpreted | FR-13, matrix #4 | R11 |
| 1.1-API-008 | API | P0 | Timezone rejection on every route: missing/garbage/alias → 400 INVALID_TIMEZONE; no tz/date input yields 5xx | FR-22, NFR-4 | R7 |
| 1.1-API-009 | API | P0 | Error contract precedence shared run (id grammar → tz → date format → window → existence), both route families; INVALID_BODY on parse failure; NOT_FOUND on unmatched path; envelope total | AD-9, AC 1.1.10 | R8 |
| 1.1-API-010 | API | P0 | Fake-clock tick-per-read: clock read exactly once at route entry; single now feeds window + every recompute | AD-3, AC 1.1.11 | R6 |
| 1.1-API-011 | API | P0 | Midnight materializes on read: check in at T; advance fake clock past midnight → GET shows at-risk same length; again → broken 0; no scheduler | FR-19, AC 1.1.11 | R3, R6 |
| 1.1-API-012 | API | P0 | Repository pin: insert dates out of order → completion-dates query returns strictly ascending | AD-3/12, AC 1.1.2 | R4 |
| 1.1-API-013 | API | P1 | Create/list: name trim + NAME_REQUIRED/NAME_TOO_LONG (100/101 boundary); duplicates allowed; emoji "" → null (never ""), >16 units → EMOJI_TOO_LONG; GET all incl. archived ordered by id | FR-1, AC 1.1.5 | R9 |
| 1.1-API-014 | API | P1 | INVALID_DATE: non-YYYY-MM-DD grammar and impossible dates (2026-02-30) → 400, before window check | AD-9 | R8 |
| 1.1-API-015 | API | P2 | New habit → Not Started row; schema bootstrap idempotent (double init safe); PRAGMA foreign_keys ON; CASCADE delete of completions | AC 1.1.2 | R9 |

### Coverage matrix — Stories 1.2 / 1.3 / 1.4 (shell around the core)

| ID | Level | P | Scenario | Verifies | Risk |
|---|---|---|---|---|---|
| 1.2-UNIT-001 | Unit (web) | P0 | todayLocalDate at simulated 23:59 in non-UTC zone (injected now) returns that zone's date, not UTC's | AD-17, AC 1.2.3 | R1 |
| 1.2-API-001 | API | P1 | PATCH partial semantics: absent keys unchanged; emoji null clears; tz-only body → 200 no-op; unknown id → 404; rename → byte-identical {state,length} at same Reference Time | FR-2–4, AC 1.2.1 | R12 |
| 1.2-API-002 | API | P1 | Archive preserves completion rows; archived never gates completion writes; unarchive returns honestly recomputed streak (run ended 2 days ago → Broken) | FR-3/4, matrix #12 | R12 |
| 1.2-COMP-001 | Component | P1 | Composer: success appends Not Started row with grey dash (never zero); NAME_REQUIRED/NAME_TOO_LONG render inline registry strings; field keeps focus; Esc clears | FR-1, AC 1.2.5 | — |
| 1.2-COMP-002 | Component | P1 | Rename save/cancel leaves streak display untouched; archive removes row + increments disclosure; unarchive restores creation-order position | FR-2–4, AC 1.2.9 | R12 |
| 1.2-COMP-003 | Component | P2 | Cold load renders list directly from mocked GET (no spinner); creation-order; emoji-before-name / no placeholder; empty state both variants; row order stable across interactions | FR-5/6, AC 1.2.4/8/9 | — |
| 1.3-COMP-001 | Component | P0 | Check-in tap POSTs { date: todayLocalDate(tz), timezone } — body asserted against helper value via mocked fetch | FR-7, AC 1.3.1 | R1 |
| 1.3-COMP-002 | Component | P0 | Undo tap DELETEs with row's completedToday verbatim — pinned with yesterday-dated completedToday fixture (cross-midnight session) | FR-9, AC 1.3.1 | R5 |
| 1.3-COMP-003 | Component | P0 | Row renders only server-returned {state,length}; toggle branches on completedToday !== null, never state | FR-11/18, AD-8 | R3 |
| 1.3-COMP-004 | Component | P0 | Write failure: row stays pre-tap, error.server line + Retry, never renders un-returned streak | AC 1.3.3 | R10 |
| 1.3-COMP-005 | Component | P1 | Visibility refetch: visibilitychange → GET refetch, rows re-render to server truth (Active→At Risk), no reorder | FR-19/20, AC 1.3.5 | R3 |
| 1.3-COMP-006 | Component | P1 | In-flight tap ignored until response; a11y: aria-pressed, accessible name, polite live region announcements incl. singular "1-day" | AC 1.3.3/6 | R14 |
| 1.3-COMP-007 | Component | P2 | Cold-load failure → error-state replaces list, header stays, Retry re-runs fetch; unmappable errors → error.server | AC 1.3.4 | R10 |
| 1.4-COMP-001 | Component | P1 | Four-state fixtures: solid flame + n / hollow amber flame + n / grey 0 / grey dash (never zero); 4-digit count no truncation; tabular-nums | FR-14–17/23, AC 1.4.1 | R14 |
| 1.4-COMP-002 | Component | P1 | Registry strings verbatim per state; {n} interpolation; At Risk count = run ending yesterday (same number as yesterday's Active) | FR-15/16, AC 1.4.2 | R3, R14 |
| 1.4-COMP-003 | Component | P2 | Done-today row: flame-tint + ink→ink-muted token switch (not opacity); glyph + label structurally present per state (grayscale channel) | AC 1.4.3/4 | R14 |
| 1.4-COMP-004 | Component | P2 | Reduced-motion: transitions become instant (class/attr assertion) | AC 1.4.6 | R14 |
| 1.4-MAN-001 | Manual | P1 | SM-3: populated DB, cold open → "is my streak alive?" answerable ≤ 1s; states legible icon+color+text | NFR-1, AC 1.4.7 | R13 |
| 1.4-MAN-002 | Manual | P2 | Grayscale render + WCAG 2.2 AA contrast audit vs DESIGN tokens; focus ring visible everywhere; touch targets ≥ 56/44px | NFR-2, AC 1.4.6 | R14 |

Scenario count: 21 unit (domain+web) · 17 API · 14 component · 2 manual = 54 scenarios (P0: 25, P1: 18, P2: 11, P3: 0 — nothing in this epic is deferrable polish below P2).

### NFR evidence plan (for later nfr-assess)

| NFR | Validation scenarios | Evidence artifact |
|---|---|---|
| NFR-1 | 1.4-MAN-001 (+ 1.1-UNIT-018 sanity) | Manual smoke note in story record; Vitest duration output |
| NFR-1b | UNKNOWN threshold — clarification: pin recompute budget (suggest computeStreak(3650 dates) < 5ms) or accept manual-only | Vitest bench output if adopted |
| NFR-2 | 1.4-COMP-001..004, 1.3-COMP-006, 1.4-MAN-002 | RTL suite + manual audit checklist vs DESIGN.md tokens |
| NFR-3 | Code fence review at 1.1/1.3 merge: single fetch module, relative URLs, no CORS, no telemetry | Review checklist in PR |
| NFR-4 | 1.1-API-002/008/009/014 | supertest suite (negative cases green, zero 5xx) |
| NFR-5 | Entire domain matrix + 1.1-API-010 + import-fence review | Vitest domain suite; fake-clock pin |

### Execution strategy

- **PR (every push):** root `npm test` — the entire suite (domain + API + web). All in-process, `:memory:` DB, injected clocks, mocked fetch; expected wall time well under 1 minute. No test may touch the real clock, network, or disk. There is no nightly tier — nothing is slow enough to earn one.
- **Per-story completion:** the story's manual checklist items (1.4-MAN-001/002 at Story 1.4; NFR-3 fence review at 1.1 and 1.3).
- **Release (epic done):** SM-2 manual smoke on the real built app (`npm run build && npm start`) — the only end-to-end touch, deliberately manual for MVP.

### Resource estimates (ranges)

- P0: ~10–16 h (domain matrix + API core + the three client date/render pins; includes app-factory/fake-clock/RTL fixture setup)
- P1: ~8–14 h · P2: ~3–6 h · Manual: ~1–2 h per pass
- Total: ~22–38 h, naturally spread across the four stories (test-with-story, not a separate phase); Story 1.1 carries ~60% of it.

### Quality gates

- P0 pass rate 100% — R1's three pins (1.2-UNIT-001, 1.1-API-003, 1.1-UNIT-006 + 1.3-COMP-001) green before Story 1.1/1.3 merge (R1 is a score-9 BLOCK until evidenced)
- P1 pass rate ≥ 95% (target 100% — the suite is fully deterministic; any flake is a defect by NFR-5)
- Coverage: streak.ts + dates.ts at 100% branch coverage; overall ≥ 80% line
- Score-≥6 risks (R1–R5): all mapped scenarios implemented and green before epic close
- NFR evidence artifacts above exist for every in-scope category; PASS/CONCERNS/FAIL verdicts deferred to nfr-assess
- Suite hygiene: zero ambient time reads in domain (review grep), zero skipped/.only tests on main

## Step 5: Output Generated & Validated

- **Execution mode:** sequential (epic-level is single-worker by default; autonomous run)
- **Output:** `_bmad-output/test-artifacts/test-design-epic-1.md` (template: test-design-template.md)
- **Correction during final assembly:** step-4 priority split (25/18/11) was miscounted; final document rebalanced under strict P0 criteria — demoted 1.1-API-007 (R11=3), 1.1-API-010 (R6=4), 1.1-UNIT-016 (R6=4), 1.3-COMP-004 (R10=2) to P1. Final split: **P0 29 / P1 19 / P2 6 / P3 0 = 54 scenarios.**
- **Checklist validation:** epic-level items pass — risks scored P×I correctly (verified arithmetic), ≥6 flagged with mitigation/owner/timeline, UNKNOWN threshold (NFR-1b) not guessed, priority sections carry no execution timing, execution strategy is simple PR-everything, estimates are ranges, quality gates defined, no orphaned CLI sessions, artifacts in test_artifacts only. Deviation noted in-document: P0 share 54% vs <10% guideline, justified (stakeholder-pinned score-9 matrix; unit cases cost minutes).
- **Status-file integration:** N/A — no sprint-status.yaml exists yet (pre-sprint-planning).
- **on_complete hook:** resolves empty (base customize.toml, no overrides) — skipped.
