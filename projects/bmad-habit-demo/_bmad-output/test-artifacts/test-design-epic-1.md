---
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted:
  [
    'step-01-detect-mode',
    'step-02-load-context',
    'step-03-risk-and-testability',
    'step-04-coverage-plan',
    'step-05-generate-output',
  ]
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-07-05'
inputDocuments:
  - _bmad-output/planning-artifacts/epics.md
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/addendum.md
  - _bmad-output/planning-artifacts/architecture/architecture-bmad-habit-demo-2026-07-05/ARCHITECTURE-SPINE.md
---

# Test Design: Epic 1 - Trustworthy Daily Habit Tracking (MVP)

**Date:** 2026-07-05
**Author:** Netanele (with Murat, Master Test Architect)
**Status:** Draft

---

## Executive Summary

**Scope:** Epic-level test design for Epic 1 — all four stories, with depth concentrated on Story 1.1 (streak vertical slice) and the two client-side date behaviors in Stories 1.2/1.3. Risk emphasis per stakeholder direction: timezone day-boundary correctness, missed-day reset, same-day idempotency, DST transitions, and client-clock-vs-server-clock.

**Risk Summary:**

- Total risks identified: 14
- High-priority risks (≥6): 5 — one score-9 blocker (R1, wrong-day crediting at the day boundary)
- Critical categories: DATA (streak-history integrity) and BUS (streak honesty — the product promise)
- Security: no SEC entries — no auth, no accounts, single local user by design (PRD §5); input robustness handled under NFR-4 (R7/R8)

**Coverage Summary:**

- P0 scenarios: 29 (~10–16 hours)
- P1 scenarios: 19 (~8–14 hours)
- P2 scenarios: 6 (~3–6 hours); P3: 0
- **Total effort:** ~22–38 hours (~3–5 working days), spread across the four stories (test-with-story, not a separate phase); Story 1.1 carries roughly 60%

**Strategy in one paragraph:** The architecture makes the highest-risk logic the cheapest to test — `computeStreak(completionDates, timezone, now)` is a pure function with an injectable clock (AD-3), so every timezone, DST, midnight-transition, and reset scenario is a deterministic plain-data unit test where "time passing" is just two different `now` arguments. The API layer (supertest + `:memory:` SQLite + fake clock) owns what the pure function cannot see: the two-date write window, timezone validation, the error contract, and the storage-level idempotency guarantee. The web layer (RTL + jsdom) owns the two client date behaviors that server-side tests can never catch: which date goes into the check-in body, and that Undo sends `completedToday` verbatim. No browser E2E tier exists, by design.

---

## Not in Scope

| Item | Reasoning | Mitigation |
| --- | --- | --- |
| **Browser E2E automation (Playwright/Cypress)** | Stack fence AD-1/SM-1 pins Vitest + supertest + RTL; one screen, five routes; supertest already exercises real routes + real DB + real domain | API suite is full-integration minus browser; the browser-only risk is isolated in one unit-testable helper (AD-17); manual SM-2/SM-3 smoke at release |
| **Load / performance tooling (k6 etc.)** | Single local user, synchronous SQLite; recompute is microseconds at this scale (addendum) | NFR-1 validated by manual SM-3 smoke + long-run unit sanity (1.1-UNIT-018) |
| **Contract testing (Pact)** | Single repo, single consumer; wire types shared compile-time via `@contract` type-only alias (AD-13) | TypeScript strict + `verbatimModuleSyntax` breaks the build on drift |
| **Security / penetration testing** | No auth, no accounts, no non-local network by design (PRD §5, NFR-3) | Input robustness suite (never-5xx) covers the attack surface that exists |
| **Client clock/date tampering** | Accepted trusted-client risk (PRD §11; addendum matrix row "Client clock skew") | Two-date window bounds the blast radius to ±1 day; recorded, not tested |
| **Real-time-passage tests (sleep across midnight)** | Injectable clock makes them unnecessary and they would be slow/flaky | All time-passage scenarios expressed as two `now` values in one test |

---

## Risk Assessment

Scores are inherent (pre-mitigation) risk, probability × impact per `probability-impact.md`. The mitigation column is the planned test evidence; residual risk after green tests is low for all entries.

### High-Priority Risks (Score ≥6)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner | Timeline |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R1 | DATA | Wrong-day crediting at the day boundary: client derives the check-in date via a UTC/locale API (`toISOString()`), or server evaluates today/yesterday in server locale instead of the request's IANA timezone. Near-midnight tap credits the wrong calendar day. The addendum calls this the top real-world failure mode — and it is invisible to server-only tests because the wire request is well-formed | 3 | 3 | **9** | Three-level pin: 1.2-UNIT-001 (client date at 23:59 non-UTC), 1.1-API-002/003 (server window + near-midnight race), 1.1-UNIT-001/006 (domain boundary math). All green before Story 1.1/1.3 merge | Story 1.1 + 1.3 dev | Story 1.1/1.3 merge |
| R2 | DATA | DST transitions break run continuity: a 23h/25h day counted as 0 or 2 days if seconds arithmetic (`now − 86400`) sneaks into "yesterday" | 2 | 3 | **6** | 1.1-UNIT-002/003 (spring-forward, fall-back), 1.1-UNIT-004/005 (leap day, year boundary), 1.1-UNIT-019 (calendar helpers); AD-11 fence: calendar Y-M-D arithmetic only, no date libraries | Story 1.1 dev | Story 1.1 merge |
| R3 | BUS | Missed-day reset dishonest: off-by-one in the Active → At Risk → Broken boundaries, or an accidental grace day — breaks the honesty invariant the product stands on (SM-C2) | 2 | 3 | **6** | 1.1-UNIT-007..014 (state machine + transitions on read), 1.1-API-011 (midnight materializes on read); state evaluation order pinned | Story 1.1 dev | Story 1.1 merge |
| R4 | DATA | Same-day idempotency not a storage guarantee: `UNIQUE(habit_id, local_date)` or `INSERT OR IGNORE` missing/drifted → double-tap race writes two rows → duplicate dates violate the `computeStreak` input contract and inflate the streak | 2 | 3 | **6** | 1.1-API-004 (duplicate POST → 200, unchanged streak, exactly one row; SM-2 as a test), 1.1-API-012 (`ORDER BY local_date ASC` repository pin) | Story 1.1 dev | Story 1.1 merge |
| R5 | DATA | Undo deletes the wrong day: client re-derives "today" at deletion instead of sending `completedToday` verbatim → undo-after-midnight destroys yesterday's completion | 2 | 3 | **6** | 1.3-COMP-002 (verbatim `completedToday` with a yesterday-dated fixture), 1.1-API-005 (undo-after-midnight), 1.1-UNIT-015 (fallback semantics) | Story 1.1 + 1.3 dev | Story 1.3 merge |

### Medium-Priority Risks (Score 3–4)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R6 | TECH | Clock discipline erodes: ambient `new Date()` in domain, or the injected clock read more than once per request → a midnight-spanning request becomes self-inconsistent; the matrix loses determinism | 2 | 2 | 4 | 1.1-API-010 (fake clock ticks per read; single read pinned), 1.1-UNIT-016 (determinism); import-fence review grep | Story 1.1 dev |
| R7 | TECH | Timezone validation drift: deprecated alias (`US/Pacific`) accepted, invalid tz → 5xx, or browser-vs-Node ICU skew rejects a legitimately detected zone | 2 | 2 | 4 | 1.1-UNIT-020 (both directions), 1.1-API-008 (every route, never 5xx); ICU skew is an accepted risk (AD-7) surfaced as the honest error-state | Story 1.1 dev |
| R8 | OPS | Error contract erosion: envelope not total (body-parse failures or unmatched routes leak), or 400-vs-404 precedence drifts between route families | 2 | 2 | 4 | 1.1-API-009 (shared precedence run over both route families; `INVALID_BODY`, `NOT_FOUND` envelopes), 1.1-API-014 (`INVALID_DATE`) | Story 1.1 dev |
| R9 | TECH | Scaffold misconfiguration (TS strict, `verbatimModuleSyntax`, `@contract` alias, workspace scripts) blocks or silently weakens every downstream suite | 2 | 2 | 4 | AC 1.1.1 scaffold checks; root `npm test` runs both workspaces; value-import of `@contract` must fail the build | Story 1.1 dev |
| R14 | BUS | Accessibility floor miss: color-only state encoding, missing `aria-pressed`/`aria-live`, broken focus order (WCAG 2.2 AA) | 2 | 2 | 4 | 1.3-COMP-006, 1.4-COMP-001..004 (structural a11y assertions), 1.4-MAN-002 (contrast/grayscale audit) | Story 1.3 + 1.4 dev |
| R11 | DATA | Travel reinterpretation: a later read with a different timezone reinterprets stored `local_date` (structurally hard — no timestamp columns exist) | 1 | 3 | 3 | 1.1-API-007 (NYC → Tokyo write-time stamping) | Story 1.1 dev |
| R12 | BUS | Archive/unarchive dishonesty: unarchive repairs a streak that should read Broken, or archive mutates completions | 1 | 3 | 3 | 1.2-API-001/002 (honest recompute, completions preserved, `archived` never gates writes) | Story 1.2 dev |

### Low-Priority Risks (Score 1–2)

| Risk ID | Category | Description | Probability | Impact | Score | Action |
| --- | --- | --- | --- | --- | --- | --- |
| R10 | BUS | Client/server clock skew: client-computed date lands outside the server window (client ahead across midnight → 400 as "future"; client behind → absorbed by the yesterday window) | 1 | 2 | 2 | Document. The design answer: two-date window absorbs ±1 day; beyond that is accepted trusted-client risk (PRD §11). Window boundary pinned with the fake server clock (1.1-API-002); write-failure UX keeps the row pre-tap (1.3-COMP-004) |
| R13 | PERF | NFR-1 miss: cold render >1s or perceptible recompute latency | 1 | 2 | 2 | Document/monitor. 1.4-MAN-001 smoke; no spinner/skeleton allowed, so a regression is immediately visible |

### Risk Category Legend

- **TECH**: Technical/Architecture (flaws, integration, scalability)
- **SEC**: Security (access controls, auth, data exposure) — no entries by design
- **PERF**: Performance (SLA violations, degradation, resource limits)
- **DATA**: Data Integrity (loss, corruption, inconsistency)
- **BUS**: Business Impact (UX harm, logic errors, broken product promise)
- **OPS**: Operations (deployment, config, monitoring)

---

## NFR Planning

Thresholds and planned evidence for a later `nfr-assess`; no PASS/CONCERNS/FAIL verdicts here.

| NFR Category | Requirement / Threshold | Risk Link | Planned Validation | Evidence Needed |
| --- | --- | --- | --- | --- |
| Performance (NFR-1) | Daily List renders ≤ 1 s of app open on a local machine | R13 | Manual SM-3 smoke on a populated DB (1.4-MAN-001); long-run unit sanity (1.1-UNIT-018) | Smoke note in story record; Vitest duration output |
| Accessibility (NFR-2) | WCAG 2.2 AA; state never color-alone; 4-digit layout; contrast ≥ 4.5:1 text / ≥ 3:1 glyphs | R14 | RTL structural tests (1.4-COMP-001..004, 1.3-COMP-006); manual grayscale + contrast audit vs DESIGN.md tokens (1.4-MAN-002) | RTL suite green; audit checklist |
| Privacy / local-first (NFR-3) | Zero non-local network, zero telemetry, single DB file | — | Code-fence review at Story 1.1/1.3 merge: one fetch module, relative `/api/*` only, no CORS, stderr-only logging | PR review checklist |
| Robustness (NFR-4) | Malformed input → 400-class with actionable message; never 5xx | R7, R8 | API negative suite (1.1-API-002/008/009/014) | supertest suite green, zero 5xx in negative cases |
| Determinism / testability (NFR-5) | Pure domain function; injected clock read once per request; no ambient time; plain-data matrix | R6 | Entire domain matrix; fake-clock tick pin (1.1-API-010); import-fence review | Vitest domain suite; review grep results |

**Unknown thresholds:** NFR-1's "no perceptible latency" for recompute-on-read is unquantified. Clarification item for the team: either pin a budget (suggestion to evaluate: `computeStreak` over ~10 years of dates < 5 ms in a unit bench — a proposal, not an adopted value) or accept manual-only validation. Do not silently adopt a number.

---

## Entry Criteria

- [ ] Epic 1 stories and ACs approved (epics.md status: current)
- [ ] Story 1.1 scaffold merged: app factory constructible under supertest with `:memory:` SQLite and an injected fake clock (AC 1.1.1/1.1.2)
- [ ] Fake-clock helper and RTL + jsdom + mocked-fetch setup available in their workspaces
- [ ] Root `npm test` runs both workspace suites (SM-1)

## Exit Criteria

- [ ] All P0 tests passing (100%, no exceptions)
- [ ] All P1 tests passing or failures triaged with written rationale
- [ ] No open bugs on score-≥6 risk paths
- [ ] `streak.ts` + `dates.ts` at 100% branch coverage
- [ ] Manual checklist done: SM-2 smoke on built app, SM-3 one-second legibility, grayscale/contrast audit
- [ ] NFR evidence artifacts exist for every in-scope category (table above)

---

## Test Coverage Plan

> **Note:** P0/P1/P2 designate priority and risk linkage, **not** execution timing. Everything runs on every PR (see Execution Strategy). Level ownership: domain unit = streak math; web unit = the one client date computation; API = window/validation/contract/storage; component = rendering, request bodies, a11y. The single deliberate cross-level overlap is R1 (near-midnight), covered at three levels because each catches a different wrong-day bug.
>
> P0 is 54% of scenarios — far above the usual <10% guideline, deliberately: the stakeholder-pinned ~20-case domain matrix (PRD addendum, AC 1.1.4) is the release bar for a score-9 risk, and each plain-data unit case costs minutes, not hours. Priority here tracks risk, not implementation cost.

### P0 (Critical)

**Criteria:** Blocks the core journey + linked to high risk (≥6) + no workaround.

| Test ID | Level | Scenario | Verifies | Risk Link |
| --- | --- | --- | --- | --- |
| 1.1-UNIT-001 | Unit | Same instant → different Local Dates in `Pacific/Auckland` vs `America/Los_Angeles`; each honored | FR-12, AC 1.1.4 | R1 |
| 1.1-UNIT-002 | Unit | DST spring-forward day (23h) = one calendar day; run spanning it unbroken | FR-21 | R2 |
| 1.1-UNIT-003 | Unit | DST fall-back day (25h) = one calendar day; run unbroken | FR-21 | R2 |
| 1.1-UNIT-004 | Unit | Leap day Feb 28 → 29 → Mar 1 consecutive | FR-21 | R2 |
| 1.1-UNIT-005 | Unit | Year boundary Dec 31 → Jan 1 consecutive | FR-21 | R2 |
| 1.1-UNIT-006 | Unit | 23:59 + 00:01 completions = two consecutive days (calendar days, not 24h windows) | FR-21 | R1 |
| 1.1-UNIT-007 | Unit | Completions until two days ago → Broken, length 0 (missed-day reset, no partial credit) | FR-16 | R3 |
| 1.1-UNIT-008 | Unit | Never completed → Not Started length 0, not Broken | FR-17 | R3 |
| 1.1-UNIT-009 | Unit | Run ending today → Active, length = consecutive run ending today | FR-14 | R3 |
| 1.1-UNIT-010 | Unit | Run ending yesterday, none today → At Risk, length = run ending yesterday | FR-15 | R3 |
| 1.1-UNIT-011 | Unit | Same dates: `now` 23:59 → Active n; `now` 00:01 next day → At Risk n (same length; transition purely on read) | FR-19 | R3, R6 |
| 1.1-UNIT-012 | Unit | At Risk + one more midnight → Broken 0 on next read | FR-16/19 | R3 |
| 1.1-UNIT-013 | Unit | At Risk run n + today appended → Active n+1 | FR-15/18 | R3 |
| 1.1-UNIT-014 | Unit | Broken or Not Started + today appended → Active 1 | FR-16/17/18 | R3 |
| 1.1-UNIT-015 | Unit | Today's date removed (undo) → falls back to At Risk / Broken / Not Started; run ending yesterday undamaged | FR-9 | R5 |
| 1.1-API-001 | API | POST check-in today-dated → 200 full HabitRow, `active` n+1/1, `completedToday` = stored date | FR-7/18, AC 1.1.6 | R1 |
| 1.1-API-002 | API | Shared window, POST + DELETE: today OK, yesterday OK, tomorrow → 400 `DATE_OUT_OF_WINDOW`, 2 days past → 400 — evaluated in request tz at the fake clock's Reference Time | FR-10, AC 1.1.9 | R1, R10 |
| 1.1-API-003 | API | Near-midnight race: fake clock 00:00:01, yesterday-dated POST accepted, credited to the carried date | FR-7/10/13 | R1 |
| 1.1-API-004 | API | Duplicate POST same (habit, date) → 200, streak unchanged, exactly one row (SM-2 sequence as a test) | FR-8, AC 1.1.7 | R4 |
| 1.1-API-005 | API | Undo-after-midnight: complete 23:50, clock → 00:10, DELETE carries pre-midnight date → 200, correct fallback | FR-9 | R5 |
| 1.1-API-006 | API | DELETE of absent in-window completion → 200 no-op returning current HabitRow | AD-6, AC 1.1.8 | R5 |
| 1.1-API-008 | API | Timezone rejection on every route: missing/garbage/alias → 400 `INVALID_TIMEZONE`; no tz/date input yields 5xx | FR-22, NFR-4 | R7 |
| 1.1-API-009 | API | Error-contract precedence shared run (id grammar → tz → date format → window → existence) over both route families; `INVALID_BODY`, `NOT_FOUND`; envelope total | AD-9, AC 1.1.10 | R8 |
| 1.1-API-011 | API | Midnight materializes on read: check in at T; advance clock past midnight → GET `at-risk` same length; again → `broken` 0; no scheduler | FR-19, AC 1.1.11 | R3, R6 |
| 1.1-API-012 | API | Repository pin: insert dates out of order → completion-dates query returns strictly ascending | AD-3/12, AC 1.1.2 | R4 |
| 1.2-UNIT-001 | Unit (web) | `todayLocalDate` at simulated 23:59 in a non-UTC zone (injected `now`) returns that zone's date, not UTC's | AD-17, AC 1.2.3 | R1 |
| 1.3-COMP-001 | Component | Check-in tap POSTs `{ date: todayLocalDate(tz), timezone }` — body asserted against the helper's value via mocked fetch | FR-7, AC 1.3.1 | R1 |
| 1.3-COMP-002 | Component | Undo tap DELETEs with the row's `completedToday` verbatim — pinned with a yesterday-dated fixture (cross-midnight session) | FR-9, AC 1.3.1 | R5 |
| 1.3-COMP-003 | Component | Row renders only server-returned `{state, length}`; toggle branches on `completedToday !== null`, never on `state` | FR-11/18, AD-8 | R3 |

**Total P0:** 29 scenarios (15 domain unit, 10 API, 1 web unit, 3 component), ~10–16 hours including fixture setup.

### P1 (High)

**Criteria:** Core workflows + medium risk (3–4) + architecture pins that keep the suite trustworthy.

| Test ID | Level | Scenario | Verifies | Risk Link |
| --- | --- | --- | --- | --- |
| 1.1-UNIT-016 | Unit | Determinism: identical (dates, tz, now) → identical result on repeated calls | FR-11, NFR-5 | R6 |
| 1.1-UNIT-017 | Unit | Gap mid-history: only the run ending today/yesterday counts | FR-14/15 | R3 |
| 1.1-UNIT-018 | Unit | 1,000+ consecutive dates: correct length, sane duration | FR-14, NFR-1 | R13 |
| 1.1-UNIT-019 | Unit | `dates.ts` helpers: yesterday across month/year/leap boundaries; local-date-from-instant with explicit tz | FR-12/21, AD-11 | R1, R2 |
| 1.1-UNIT-020 | Unit | Timezone validator both directions: canonical accepted, alias (`US/Pacific`) rejected | FR-22, AD-7 | R7 |
| 1.1-API-007 | API | Travel: NYC-dated check-in; GET with `Asia/Tokyo` tz → stored `local_date` never reinterpreted | FR-13 | R11 |
| 1.1-API-010 | API | Fake clock ticks per read: clock read exactly once at route entry; that single `now` feeds window + every recompute | AD-3, AC 1.1.11 | R6 |
| 1.1-API-013 | API | Create/list: name trim, `NAME_REQUIRED`/`NAME_TOO_LONG` at the 100/101 boundary, duplicates allowed; emoji `""` → `null` (never `""`), >16 units → `EMOJI_TOO_LONG`; GET all incl. archived, ordered by id | FR-1, AC 1.1.5 | R9 |
| 1.1-API-014 | API | `INVALID_DATE`: bad grammar and impossible dates (2026-02-30) → 400, checked before the window | AD-9 | R8 |
| 1.2-API-001 | API | PATCH partial semantics: absent keys unchanged; `emoji: null` clears; tz-only body → 200 no-op; unknown id → 404; rename → byte-identical `{state, length}` at the same Reference Time | FR-2–4, AC 1.2.1 | R12 |
| 1.2-API-002 | API | Archive preserves completions; `archived` never gates completion writes; unarchive → honestly recomputed streak (run ended 2 days ago → Broken) | FR-3/4 | R12 |
| 1.2-COMP-001 | Component | Composer: success appends Not Started row with grey dash (never zero); both validation errors render registry strings inline; focus kept; Esc clears | FR-1, AC 1.2.5 | — |
| 1.2-COMP-002 | Component | Rename save/cancel leaves streak display untouched; archive removes row + increments disclosure; unarchive restores creation-order position | FR-2–4, AC 1.2.9 | R12 |
| 1.3-COMP-004 | Component | Write failure: row stays pre-tap; `error.server` line + Retry; never renders a streak the server didn't return | AC 1.3.3 | R10 |
| 1.3-COMP-005 | Component | `visibilitychange` → silent refetch; rows re-render to server truth (Active → At Risk), no reorder | FR-19/20, AC 1.3.5 | R3 |
| 1.3-COMP-006 | Component | In-flight tap ignored; `aria-pressed`, accessible name, polite live-region announcements incl. singular "1-day" | AC 1.3.3/6 | R14 |
| 1.4-COMP-001 | Component | Four-state fixtures: solid flame + n / hollow amber flame + n / grey 0 / grey dash (never zero); 4-digit count uncut; tabular-nums | FR-14–17/23, AC 1.4.1 | R14 |
| 1.4-COMP-002 | Component | Registry strings verbatim; `{n}` interpolation; At Risk count = run ending yesterday (same number as yesterday's Active) | FR-15/16, AC 1.4.2 | R3, R14 |
| 1.4-MAN-001 | Manual | SM-3: populated DB, cold open → "is my streak alive?" answerable ≤ 1 s; states legible by icon + color + text | NFR-1, AC 1.4.7 | R13 |

**Total P1:** 19 scenarios (several rows bundle multiple assertions), ~8–14 hours.

### P2 (Medium)

**Criteria:** Secondary flows + low risk + presentation depth.

| Test ID | Level | Scenario | Verifies | Risk Link |
| --- | --- | --- | --- | --- |
| 1.1-API-015 | API | New habit → Not Started row; idempotent bootstrap (double init safe); `PRAGMA foreign_keys` ON; CASCADE delete | AC 1.1.2 | R9 |
| 1.2-COMP-003 | Component | Cold load renders directly from mocked GET (no spinner); creation order; emoji-before-name / no placeholder; empty state both variants; order stability | FR-5/6, AC 1.2.4/8/9 | — |
| 1.3-COMP-007 | Component | Cold-load failure → error-state replaces list, header stays, Retry re-fetches; unmappable errors → `error.server` | AC 1.3.4 | R10 |
| 1.4-COMP-003 | Component | Done-today row: flame-tint + ink → ink-muted token switch (not opacity); glyph + label structurally present per state | AC 1.4.3/4 | R14 |
| 1.4-COMP-004 | Component | Reduced motion: transitions become instant (class/attr assertion) | AC 1.4.6 | R14 |
| 1.4-MAN-002 | Manual | Grayscale render + WCAG 2.2 AA contrast audit vs DESIGN tokens; focus ring everywhere; touch targets ≥ 56/44 px | NFR-2, AC 1.4.6 | R14 |

**Total P2:** 6 scenarios (component rows above bundle several assertions), ~3–6 hours.

### P3 (Low)

None. Nothing in this epic is deferrable polish below P2 — the MVP was already cut to its risk core.

---

## Execution Strategy

**Philosophy: run everything on every PR.** The whole suite is in-process — plain-data unit tests, supertest against the app factory with `:memory:` SQLite and an injected fake clock, RTL with mocked fetch. Expected wall time is well under a minute; there is nothing slow enough to earn a nightly tier.

- **Every PR:** root `npm test` (all three suites). No test may touch the real clock, the network, or the disk.
- **Per story completion:** that story's manual items (1.4-MAN-001/002 at Story 1.4; NFR-3 code-fence review at Stories 1.1 and 1.3).
- **Release (epic close):** SM-2 manual smoke against the real built app (`npm run build && npm start`) — the only end-to-end touch, deliberately manual for MVP.

---

## Resource Estimates

| Priority | Scenarios | Effort (range) | Notes |
| --- | --- | --- | --- |
| P0 | 29 | ~10–16 h | Includes one-time setup: fake-clock helper, app factory under supertest, RTL fixtures |
| P1 | 19 | ~8–14 h | Standard coverage |
| P2 | 6 | ~3–6 h | Simple scenarios + manual audit |
| Manual passes | 2 | ~1–2 h per pass | SM-2/SM-3 + a11y audit |
| **Total** | **54** | **~22–38 h (~3–5 days)** | Spread across the four stories; Story 1.1 ≈ 60% |

### Prerequisites

**Test data:**

- Plain-data date-array fixtures for the domain matrix (no factories needed — inputs are literal arrays of `YYYY-MM-DD` strings with a fixed `now`/`timezone` per case)
- HabitRow fixtures for the four states (incl. a 4-digit-count row and a yesterday-dated `completedToday` row)

**Tooling (all pinned by architecture, Story 1.1):**

- Vitest 4.1 both workspaces; supertest (pin version at scaffold); @testing-library/react + @testing-library/dom; jsdom
- Fake clock: a plain `() => Date` closure injected into the app factory — no timer-mocking library needed

**Environment:**

- None beyond Node.js 24. No browsers, no containers, no network.

---

## Quality Gate Criteria

### Pass/Fail Thresholds

- **P0 pass rate:** 100% — R1's pins (1.2-UNIT-001, 1.1-API-003, 1.1-UNIT-006, 1.3-COMP-001) green before Story 1.1/1.3 merge; R1 is a score-9 BLOCK until evidenced
- **P1 pass rate:** ≥95% (target 100% — the suite is fully deterministic; per NFR-5, any flaky test is itself a defect)
- **P2 pass rate:** ≥90% (informational)
- **High-risk mitigations:** all R1–R5 mapped scenarios implemented and green before epic close

### Coverage Targets

- `streak.ts` + `dates.ts`: 100% branch coverage (small pure modules; anything less means an untested calendar branch)
- Overall line coverage: ≥80%
- Error contract: 100% of AD-9's fixed code set exercised at least once

### Non-Negotiable Requirements

- [ ] All P0 tests pass
- [ ] No score-≥6 risk unmitigated
- [ ] NFR-4 negative suite: zero 5xx across all malformed-input cases
- [ ] Zero ambient time reads in `api/src/domain/` (review grep for argless `new Date()`, `Date.now()`, `Intl` without explicit `timeZone`)
- [ ] Zero skipped or `.only` tests on main
- [ ] Planned NFR evidence exists per the NFR Planning table; verdicts deferred to `nfr-assess`

---

## Mitigation Plans

### R1: Wrong-day crediting at the day boundary (Score: 9)

**Mitigation Strategy:** Three independent pins, one per level, each catching a distinct wrong-day bug: (1) web unit — `todayLocalDate(timezone, now)` at a simulated 23:59 in a non-UTC zone returns that zone's date (catches UTC-derived client dates, the failure server tests can't see); (2) API — the shared two-date window evaluated with the fake server clock, plus the 00:00:01 yesterday-dated acceptance (catches server-locale evaluation); (3) domain — cross-timezone same-instant and 23:59+00:01 consecutiveness (catches boundary math). Plus 1.3-COMP-001 asserting the tap's request body uses the helper's value.
**Owner:** Story 1.1 dev (domain + API), Story 1.3 dev (client)
**Timeline:** Before Story 1.1 merge (domain/API) and Story 1.3 merge (client)
**Status:** Planned
**Verification:** All four pins green in CI; review confirms no `toISOString()`/`getUTC*`/locale-defaulting API in `web/` (AD-17 ban).

### R2: DST transitions break continuity (Score: 6)

**Mitigation Strategy:** Fixed-clock unit cases on real DST dates in a DST-observing zone (spring-forward and fall-back), plus leap-day and year-boundary cases; `dates.ts` helper tests for calendar-day subtraction across boundaries. Structural guard: AD-11 confines all date arithmetic to `dates.ts` as Y-M-D calendar math — review rejects any seconds arithmetic.
**Owner:** Story 1.1 dev · **Timeline:** Story 1.1 merge · **Status:** Planned
**Verification:** 1.1-UNIT-002..005, 019 green; grep shows no `86400`/epoch math in domain.

### R3: Missed-day reset dishonest (Score: 6)

**Mitigation Strategy:** Full state-machine coverage as plain data: the four states, the evaluation order (Active → At Risk → Broken → Not Started), the three read-transitions driven only by a later `now`, and the check-in transitions. The API-level midnight-materializes test proves the same truth through the full stack.
**Owner:** Story 1.1 dev · **Timeline:** Story 1.1 merge · **Status:** Planned
**Verification:** 1.1-UNIT-007..014 + 1.1-API-011 green; Broken always reports length 0.

### R4: Idempotency not a storage guarantee (Score: 6)

**Mitigation Strategy:** Prove the guarantee at the storage layer, not the app layer: duplicate POST returns 200 with unchanged streak while a direct row count shows exactly one completion; repository ordering pin (`ORDER BY local_date ASC` with out-of-order inserts) protects `computeStreak`'s input contract. SM-2 encoded as a permanent API test.
**Owner:** Story 1.1 dev · **Timeline:** Story 1.1 merge · **Status:** Planned
**Verification:** 1.1-API-004, 1.1-API-012 green.

### R5: Undo deletes the wrong day (Score: 6)

**Mitigation Strategy:** Pin the invariant "Undo never re-derives today" at both ends: component test asserts DELETE carries the row's `completedToday` verbatim using a fixture where `completedToday` is yesterday-dated (the cross-midnight session); API test executes the full undo-after-midnight sequence with the fake clock and asserts the pre-midnight completion is the one removed.
**Owner:** Story 1.1 dev (API), Story 1.3 dev (client) · **Timeline:** Story 1.3 merge · **Status:** Planned
**Verification:** 1.3-COMP-002, 1.1-API-005, 1.1-UNIT-015 green.

---

## Assumptions and Dependencies

### Assumptions

1. The client's clock, timezone, and supplied Local Date are trusted (PRD §11); tampering — including a crafted yesterday-dated check-in inside the FR-10 window — is tolerated in a single-user local-first app. Tests pin the window, not the user's wall clock.
2. The ~20-case addendum matrix is the agreed floor for domain coverage (SM-1); this design's 20 domain-unit scenarios are its superset realization.
3. `Intl` data (ICU) in Node 24 and evergreen browsers agree on canonical IANA zone names for practical purposes; residual skew is an accepted risk surfaced as an honest error-state (AD-7).
4. jsdom + RTL is sufficient for all web assertions in scope; nothing in the epic requires real layout/paint measurements except the manual items.

### Dependencies

1. Story 1.1 scaffold (app factory, fake clock injection, `:memory:` DB, root `npm test`) — required before any API test runs.
2. supertest and @testing-library/* versions pinned at scaffold (architecture stack table left them unpinned).
3. Microcopy registry strings finalized in EXPERIENCE.md (already resolved per UX-DR11) — 1.4-COMP-002 asserts them verbatim.

### Risks to Plan

- **Risk:** The domain matrix gets written against the implementation's private helpers instead of the public `computeStreak` contract.
  - **Impact:** Refactors break tests without behavior changes; matrix loses its role as the contract's executable spec.
  - **Contingency:** Review rule — domain tests import only `computeStreak` (and `dates.ts` public helpers), never internals.
- **Risk:** DST cases written with a non-DST zone or a date where the zone rule changed between ICU versions.
  - **Impact:** False confidence; test asserts nothing.
  - **Contingency:** Use well-established transitions (e.g., `America/New_York` 2026-03-08 / 2026-11-01) and assert the local-date mapping itself inside the test.

---

## Interworking & Regression

| Service/Component | Impact | Regression Scope |
| --- | --- | --- |
| **Single system (api + web, one repo)** | Stories 1.2–1.4 repeatedly modify `App.tsx`, `habit-row`, routes, and repository | Root `npm test` (the full suite) is the regression net on every PR; no cross-team or cross-service coordination exists |

---

## Follow-on Workflows (Manual)

- Run `*atdd` to generate failing P0 test scaffolds for Story 1.1 (separate workflow; not auto-run).
- Run `*automate` for broader coverage once implementation exists.
- Run `*nfr-assess` after Story 1.4 to turn the NFR Planning table into PASS/CONCERNS/FAIL with evidence.
- Run `*trace` at epic close for the AC-to-test traceability gate.

---

## Approval

**Test Design Approved By:**

- [ ] Product Manager: __________ Date: ______
- [ ] Tech Lead: __________ Date: ______
- [ ] QA Lead: __________ Date: ______

**Comments:** Generated autonomously (non-interactive run); review the two flagged items: the P0-share deviation rationale and the NFR-1b unknown threshold.

---

## Appendix

### Knowledge Base References

- `risk-governance.md` — risk classification framework and gate rules
- `probability-impact.md` — 1–9 scoring methodology
- `test-levels-framework.md` — level selection and duplicate-coverage guard
- `test-priorities-matrix.md` — P0–P3 criteria

### Related Documents

- PRD: `_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md` (+ `addendum.md` — the ~20-case edge matrix)
- Epic: `_bmad-output/planning-artifacts/epics.md` (Epic 1, Stories 1.1–1.4)
- Architecture: `_bmad-output/planning-artifacts/architecture/architecture-bmad-habit-demo-2026-07-05/ARCHITECTURE-SPINE.md` (AD-1..17)
- UX: `_bmad-output/planning-artifacts/ux-designs/ux-bmad-habit-demo-2026-07-05/` (EXPERIENCE.md, DESIGN.md)

---

**Generated by:** BMad TEA Agent — Test Architect Module (Murat)
**Workflow:** `bmad-testarch-test-design` (Epic-Level mode, autonomous run)
**Version:** 4.0 (BMad v6)
