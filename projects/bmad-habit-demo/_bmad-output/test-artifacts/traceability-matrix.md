---
stepsCompleted:
  - step-01-load-context
  - step-02-discover-tests
  - step-03-map-criteria
  - step-04-analyze-gaps
  - step-05-gate-decision
lastStep: step-05-gate-decision
lastSaved: '2026-07-05'
workflowType: testarch-trace
inputDocuments:
  - _bmad-output/implementation-artifacts/1-1-streak-core-vertical-slice-with-project-scaffold.md
  - _bmad-output/test-artifacts/test-design-epic-1.md
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md
  - api/src/domain/streak.test.ts
  - api/src/domain/dates.test.ts
  - api/src/http/routes.test.ts
  - web/src/App.test.tsx
coverageBasis: acceptance_criteria
oracleConfidence: high
oracleResolutionMode: formal_requirements
oracleSources:
  - _bmad-output/implementation-artifacts/1-1-streak-core-vertical-slice-with-project-scaffold.md
  - _bmad-output/test-artifacts/test-design-epic-1.md
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md
externalPointerStatus: not_used
tempCoverageMatrixPath: _bmad-output/test-artifacts/traceability/e2e-trace-summary.json
---

# Traceability Matrix & Gate Decision — Story 1.1: Streak Core Vertical Slice

**Target:** Story 1.1 — Streak Core Vertical Slice with Project Scaffold
**Date:** 2026-07-05
**Evaluator:** Netanele (TEA Agent — Murat, Master Test Architect)
**Gate Type:** story
**Decision Mode:** deterministic
**Coverage Oracle:** acceptance_criteria (formal requirements)
**Oracle Confidence:** high
**Oracle Sources:**
- `_bmad-output/implementation-artifacts/1-1-streak-core-vertical-slice-with-project-scaffold.md` (Story 1.1 ACs + Dev Notes)
- `_bmad-output/test-artifacts/test-design-epic-1.md` (P0/P1/P2 test scenario catalogue)
- `_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md` (FR-7–FR-22, NFR-1–NFR-5)

> **Scope note:** This gate covers Story 1.1 only — the implemented streaks vertical slice.
> Test IDs prefixed `1.2-*`, `1.3-*`, and `1.4-*` belong to later, unimplemented stories and are
> explicitly excluded from coverage counts and gap analysis.

---

## PHASE 1: REQUIREMENTS TRACEABILITY

### Oracle Resolution

Story 1.1 has 11 formal Acceptance Criteria (ACs 1.1.1–1.1.11). The test design formalised these into
named test scenarios — 25 P0, 9 P1, and 1 P2 — which form the stable oracle items for this gate.

**Oracle hierarchy used (resolution order):**
1. Test design scenario catalogue (`test-design-epic-1.md`) — primary trace target (formal, named, prioritised)
2. Story 1.1 acceptance criteria (`1-1-*.md`) — secondary source for coverage intent verification
3. PRD functional requirements (FR-7 to FR-22) — tertiary source for risk linkage

**External pointer status:** not_used

---

### Coverage Summary

| Priority  | Total Scenarios | FULL Coverage | PARTIAL | Coverage % | Status       |
| --------- | --------------- | ------------- | ------- | ---------- | ------------ |
| P0        | 25              | 25            | 0       | 100%       | ✅ MET       |
| P1        | 9               | 8             | 1       | 89%        | ⚠️ CONCERNS  |
| P2        | 1               | 1             | 0       | 100%       | ✅ MET       |
| P3        | 0               | —             | —       | N/A        | N/A          |
| **Total** | **35**          | **34**        | **1**   | **97%**    | ✅ MET       |

**Legend:**
- ✅ MET — Coverage meets quality gate threshold
- ⚠️ CONCERNS — Coverage below target but above minimum
- ❌ FAIL — Coverage below minimum threshold (blocker)

---

### Detailed Mapping — P0 Scenarios

#### 1.1-UNIT-001: Same instant → different Local Dates in two timezones (P0) [Risk R1, score 9]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 1 — `Pacific/Auckland vs America/Los_Angeles: same UTC instant maps to different local dates`
    - **Given:** UTC instant 2026-07-05T15:00Z (Jul 6 03:00 Auckland / Jul 5 08:00 LA)
    - **When:** `computeStreak(['2026-07-06'], 'Pacific/Auckland', now)` and `computeStreak(['2026-07-05'], 'America/Los_Angeles', now)`
    - **Then:** Both return `{ state: 'active', length: 1 }` — each zone's local date honored independently

---

#### 1.1-UNIT-002: DST spring-forward (23h day) — run spanning it unbroken (P0) [Risk R2, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 2 — `DST spring-forward: 2026-03-07 and 2026-03-08 are consecutive calendar days`
    - **Given:** `completionDates = ['2026-03-07', '2026-03-08']`, `timezone = 'America/New_York'`, `now` = 2026-03-09 noon NY
    - **When:** `computeStreak(...)` called
    - **Then:** `{ state: 'at-risk', length: 2 }` — 23-hour spring-forward day counts as a full calendar day

---

#### 1.1-UNIT-003: DST fall-back (25h day) — run unbroken (P0) [Risk R2, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 3 — `DST fall-back: 2026-10-31 and 2026-11-01 are consecutive calendar days`
    - **Given:** `completionDates = ['2026-10-31', '2026-11-01']`, `timezone = 'America/New_York'`, `now` = 2026-11-02 noon NY
    - **When:** `computeStreak(...)` called
    - **Then:** `{ state: 'at-risk', length: 2 }` — 25-hour fall-back day counts as a full calendar day

---

#### 1.1-UNIT-004: Leap day Feb 28 → 29 → Mar 1 consecutive (P0) [Risk R2, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 4 — `Feb 28 → Feb 29 → Mar 1 consecutive (leap year 2028)`
    - **Given:** `completionDates = ['2028-02-28', '2028-02-29', '2028-03-01']`, `timezone = 'UTC'`, `now` = 2028-03-01
    - **When:** `computeStreak(...)` called
    - **Then:** `{ state: 'active', length: 3 }` — leap day treated as ordinary calendar day

---

#### 1.1-UNIT-005: Year boundary Dec 31 → Jan 1 consecutive (P0) [Risk R2, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 5 — `Dec 31 → Jan 1 consecutive`
    - **Given:** `completionDates = ['2026-12-31', '2027-01-01']`, `now` = 2027-01-01
    - **When:** `computeStreak(...)` called
    - **Then:** `{ state: 'active', length: 2 }`

---

#### 1.1-UNIT-006: 23:59 + 00:01 = two consecutive calendar days, not 24h window (P0) [Risk R1, score 9]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 6 — `23:59 and 00:01 are two different calendar days, not a 24h window`
    - **Given:** Completion on 2026-07-04 (23:59 NY time) and 2026-07-05 (00:01 NY time), `now` = 2026-07-05T02:00Z
    - **When:** `computeStreak(['2026-07-04', '2026-07-05'], 'America/New_York', now)` called
    - **Then:** `{ state: 'active', length: 2 }`

---

#### 1.1-UNIT-007: Completions until two days ago → Broken, length 0 (P0) [Risk R3, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 7 — `last completion two days ago → Broken length 0`
    - **Given:** `completionDates = ['2026-07-03']`, `now` = 2026-07-05
    - **When:** `computeStreak(...)` called
    - **Then:** `{ state: 'broken', length: 0 }` — no partial credit

---

#### 1.1-UNIT-008: Never completed → Not Started length 0, not Broken (P0) [Risk R3, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 8 — `never completed → Not Started length 0, not Broken`
    - **Given:** `completionDates = []`
    - **When:** `computeStreak([], 'UTC', now)` called
    - **Then:** `{ state: 'not-started', length: 0 }` — distinct from Broken

---

#### 1.1-UNIT-009: Run ending today → Active, correct length (P0) [Risk R3, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 9 — `run ending today → Active with correct consecutive count`
    - **Given:** `completionDates = ['2026-07-03', '2026-07-04', '2026-07-05']`, `now` = 2026-07-05
    - **When:** `computeStreak(...)` called
    - **Then:** `{ state: 'active', length: 3 }`

---

#### 1.1-UNIT-010: Run ending yesterday, none today → At Risk (P0) [Risk R3, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 10 — `run ending yesterday, none today → At Risk`
    - **Given:** `completionDates = ['2026-07-03', '2026-07-04']`, `now` = 2026-07-05
    - **When:** `computeStreak(...)` called
    - **Then:** `{ state: 'at-risk', length: 2 }`

---

#### 1.1-UNIT-011: 23:59 → Active n; 00:01 next day → At Risk n (same length; transition on read only) (P0) [Risk R3/R6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 11 — `23:59 today → Active n; 00:01 next day → At Risk n (transition on read only)`
    - **Given:** Same dates, two different `now` values (23:59 NY vs 00:01 NY next day)
    - **When:** `computeStreak(['2026-07-04', '2026-07-05'], tz, t2359)` and `...t0001`
    - **Then:** `{ state: 'active', length: 2 }` → `{ state: 'at-risk', length: 2 }` — same length, no scheduler

---

#### 1.1-UNIT-012: At Risk + one more midnight → Broken 0 on next read (P0) [Risk R3, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 12 — `At Risk, then clock passes another midnight → Broken 0`
    - **Given:** Last completion Jul 4; first read Jul 5 (`at-risk`), second read Jul 6 (`broken`)
    - **When:** Same data, two different `now` values
    - **Then:** `{ state: 'at-risk', length: 1 }` → `{ state: 'broken', length: 0 }`

---

#### 1.1-UNIT-013: At Risk run n + today appended → Active n+1 (P0) [Risk R3, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 13 — `At Risk n + today completed → Active n+1`
    - **Given:** `['2026-07-04']` → at-risk 1; then `['2026-07-04', '2026-07-05']` → active 2
    - **When:** `computeStreak(...)` called twice
    - **Then:** Demonstrates n→n+1 transition correctly

---

#### 1.1-UNIT-014: Broken or Not Started + today appended → Active 1 (P0) [Risk R3, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 14 — `Broken + today completed → Active 1`
    - **Given:** Old dates with a gap (broken), then today appended
    - **Then:** `{ state: 'active', length: 1 }`
  - `streak.test.ts` case 18 — `Not Started + today completed → Active 1`
    - **Given:** `['2026-07-05']` (first ever completion)
    - **Then:** `{ state: 'active', length: 1 }`

---

#### 1.1-UNIT-015: Today's date removed (undo) → falls back correctly; run ending yesterday undamaged (P0) [Risk R5, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 15 — `undo today → falls back to At Risk if yesterday completed, run ending yesterday undamaged`
    - **Given:** Active 3 (`['2026-07-03', '2026-07-04', '2026-07-05']`); today removed → `['2026-07-03', '2026-07-04']`
    - **Then:** `{ state: 'at-risk', length: 2 }` — yesterday run undamaged

---

#### 1.1-API-001: POST check-in today → 200 active n+1/1, completedToday = stored date (P0) [Risk R1, score 9]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-001` — `creates habit and checks in → active streak 1, completedToday set`
    - **Given:** App factory with `:memory:` DB and fake clock at 2026-07-05 10pm NY
    - **When:** POST `/api/habits/1/checkins` `{ date: '2026-07-05', timezone: 'America/New_York' }`
    - **Then:** 200, `streak.state = 'active'`, `streak.length = 1`, `completedToday = '2026-07-05'`

---

#### 1.1-API-002: Date window validation — today/yesterday/tomorrow/2-days-ago (P0) [Risk R1/R10]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-002` — 6 assertions covering POST + DELETE, today/yesterday accepted, tomorrow/2-days-past rejected with `DATE_OUT_OF_WINDOW`

---

#### 1.1-API-003: Near-midnight race — clock at 00:00:01, yesterday-dated POST accepted (P0) [Risk R1, score 9]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-003` — `just after midnight, yesterday date accepted`
    - **Given:** Fake clock 2026-07-05T00:00:01Z (today = Jul 5, yesterday = Jul 4)
    - **When:** POST with `date: '2026-07-04', timezone: 'UTC'`
    - **Then:** 200, `streak.state = 'at-risk'` (yesterday completion accepted, no 400)

---

#### 1.1-API-004: Duplicate POST → 200, streak unchanged, exactly one row (SM-2) (P0) [Risk R4, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-004` — `duplicate check-in is idempotent, exactly one row`
    - **Given:** Habit checked in at 2026-07-05
    - **When:** Same POST sent a second time
    - **Then:** 200, streak still `{ active, 1 }`, DB row count = 1 (verified via direct SQL query)

---

#### 1.1-API-005: Undo-after-midnight (P0) [Risk R5, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-005` — `complete 23:50, advance clock to 00:10, DELETE pre-midnight date → correct fallback`
    - **Given:** Clock at Jul 4 23:50; check in Jul 3 and Jul 4; advance clock to Jul 5 00:10
    - **When:** DELETE `/api/habits/1/checkins/2026-07-04?timezone=UTC`
    - **Then:** 200, `completedToday = null`, `streak.state = 'broken'` (Jul 3 is now 2 days ago)

---

#### 1.1-API-006: DELETE absent in-window completion → 200 no-op (P0) [Risk R5]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-006` — `deleting a completion that does not exist returns 200 with unchanged streak`
    - **Given:** Habit with no completions
    - **When:** DELETE `/api/habits/1/checkins/2026-07-05?timezone=UTC`
    - **Then:** 200, `streak.state = 'not-started'`

---

#### 1.1-API-008: Timezone rejection on every route; no 5xx (P0) [Risk R7, score 4]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-008` — 3 test cases:
    1. Missing timezone on GET, POST habits, POST checkins, DELETE checkins → all 400 `INVALID_TIMEZONE`
    2. Garbage timezone `'Garbage/Zone'` → 400 `INVALID_TIMEZONE`
    3. Deprecated alias `'US/Pacific'` → 400 `INVALID_TIMEZONE`

---

#### 1.1-API-009: Error-contract precedence (id grammar → tz → date format → window → existence) over both route families (P0) [Risk R8, score 4]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-009` — 5 assertions: id grammar (0 → 404), non-numeric → 404, id-grammar beats tz, `INVALID_BODY` for unparseable JSON, `NOT_FOUND` for unmatched paths
  - `routes.test.ts` describe `1.1-API-009b` — full 5-step chain for both POST and DELETE: id → tz → date → window → existence; window-before-existence edge case covered

---

#### 1.1-API-011: Midnight materializes on read — active→at-risk→broken without re-checking-in (P0) [Risk R3/R6]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-011` — `check in at T, advance clock past midnight → streak transitions without re-checking-in`
    - **Given:** Check in at Jul 5 23:30; before midnight → active; after midnight → at-risk (same length); two days later → broken 0
    - **When:** Fake clock ticked between GET requests
    - **Then:** Transitions confirmed without any scheduler or job

---

#### 1.1-API-012: Repository ORDER BY pin (P0) [Risk R4, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-012` — `completions inserted out-of-order, getCompletionDates returns ascending`
    - **Given:** Completions inserted in order Jul 5, Jul 3, Jul 4 via direct SQL
    - **When:** `getCompletionDates(db, 1)` called
    - **Then:** `['2026-07-03', '2026-07-04', '2026-07-05']` — strictly ascending

---

### Detailed Mapping — P1 Scenarios

#### 1.1-UNIT-016: Determinism — identical inputs produce identical result (P1) [Risk R6, score 4]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 17 — `determinism: identical inputs always produce identical output`
    - **Given:** Same dates, timezone, now
    - **When:** `computeStreak(...)` called twice
    - **Then:** `r1 === r2` (deep equality)

---

#### 1.1-UNIT-017: Gap mid-history — only the run ending today/yesterday counts (P1) [Risk R3, score 6]

- **Coverage:** FULL ✅
- **Tests:**
  - `streak.test.ts` case 16 — `gap mid-history: only the run ending today counts, not historical runs`
    - **Given:** Dates Jul 1–2 (old run) + Jul 5 (today), now = Jul 5
    - **Then:** `{ state: 'active', length: 1 }` — old history irrelevant
  - `streak.test.ts` case 20 — `run broken by gap but current run correct`
    - **Given:** Jun 15–17 (old) + Jul 3–5 (current), now = Jul 5
    - **Then:** `{ state: 'active', length: 3 }` — only current run counted

---

#### 1.1-UNIT-018: 1,000+ consecutive dates — correct length, sane duration (P1) [Risk R13, score 2]

- **Coverage:** PARTIAL ⚠️
- **Tests (partial):**
  - `streak.test.ts` case 19 — `7-day consecutive run ending today → Active length 7`
    - **Given:** 7 consecutive dates ending today
    - **Then:** `{ state: 'active', length: 7 }` — validates correctness of multi-day run, not scale

- **Gap:**
  - **Missing:** A dedicated test with ≥1,000 consecutive `YYYY-MM-DD` strings asserting both correct length and acceptable execution time (e.g., `< 5ms` per team's NFR-1 guidance). The 7-day case proves the algorithm is structurally correct but does not exercise the O(n) traversal at scale.

- **Recommendation:** Add `1.1-UNIT-018` as: generate `Array.from({length: 1000}, ...)`, call `computeStreak`, assert `{ state: 'active', length: 1000 }` and optionally assert `Date.now() - start < 50` (generous budget for single-user load). This is a 5-minute addition.

---

#### 1.1-UNIT-019: `dates.ts` helpers — yesterday across month/year/leap boundaries; local-date-from-instant with explicit tz (P1) [Risk R1/R2]

- **Coverage:** FULL ✅
- **Tests:**
  - `dates.test.ts` describe `localDateFromInstant` — 2 tests: NY 23:59 returns NY date not UTC; Auckland vs LA same instant
  - `dates.test.ts` describe `yesterdayLocalDate` — 6 tests: normal, month boundary, year boundary, leap day (Mar 1 → Feb 29), day after leap, non-leap March 1
  - `dates.test.ts` describe `isConsecutive` — 4 tests: consecutive, same date (false), non-consecutive, month boundary

---

#### 1.1-UNIT-020: Timezone validator — canonical accepted, deprecated alias rejected (P1) [Risk R7, score 4]

- **Coverage:** FULL ✅
- **Tests:**
  - `dates.test.ts` describe `isValidIANATimezone` — 4 tests: `America/New_York` → true; `US/Pacific` → false; `Not/AZone` → false; `UTC` → true (plus implementation note: UTC added to supported set due to V8/ICU 77.1 omission)

---

#### 1.1-API-007: Travel test — NYC-dated check-in; GET with Asia/Tokyo tz → stored date never reinterpreted (P1) [Risk R11, score 3]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-007` — `NYC-dated check-in; GET with Asia/Tokyo tz → stored date never reinterpreted`
    - **Given:** Check in for 2026-07-05 in NY tz (Jul 6 02:00 UTC — NY is still Jul 5, but Tokyo is already Jul 6)
    - **When:** GET with `Asia/Tokyo` timezone (today = Jul 6)
    - **Then:** Stored date 2026-07-05 appears as `at-risk` (yesterday in Tokyo), `completedToday = null` — write-time stamping confirmed

---

#### 1.1-API-010: Clock read exactly once per request (P1) [Risk R6, score 4]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-010` — tick-counter clock asserts `readCount === 1` for POST habits (1), POST checkins (1), GET habits (1)

---

#### 1.1-API-013: Create/list — name trim, boundary validation, emoji null-normalization, GET includes archived (P1) [Risk R9, score 4]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-013` — 3 it-blocks:
    1. Empty name → `NAME_REQUIRED`; whitespace-only → `NAME_REQUIRED`; 100 chars → 200; 101 chars → `NAME_TOO_LONG`; duplicate → 200
    2. `emoji: ''` → `emoji: null`; whitespace → null; 17 chars → `EMOJI_TOO_LONG`
    3. GET includes archived habit, ordered by id

---

#### 1.1-API-014: INVALID_DATE — bad grammar and impossible dates checked before window (P1) [Risk R8, score 4]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-014` — 3 it-blocks: bad grammar (`07-05-2026`) → `INVALID_DATE`; impossible date (2026-02-30) → `INVALID_DATE`; impossible date checked before window (2026-13-05) → `INVALID_DATE` not `DATE_OUT_OF_WINDOW`

---

### Detailed Mapping — P2 Scenarios

#### 1.1-API-015: New habit → Not Started; idempotent bootstrap; PRAGMA foreign_keys ON; CASCADE delete (P2) [Risk R9]

- **Coverage:** FULL ✅
- **Tests:**
  - `routes.test.ts` describe `1.1-API-015` — 3 it-blocks:
    1. New habit → `{ state: 'not-started', length: 0 }`
    2. Idempotent bootstrap: calling `initDb` on `:memory:` then re-running DDL does not throw
    3. PRAGMA foreign_keys ON: delete habit cascades completions (count 1 → 0)

---

### Additional Tests (Bonus — not in test design P0/P1/P2 catalogue, but increase coverage)

| Test File | Content | Value |
|-----------|---------|-------|
| `streak.test.ts` case 18 | Not Started + today completed → Active 1 | Overlaps with 1.1-UNIT-014; redundant but reinforcing |
| `streak.test.ts` case 19 | 7-day consecutive run → Active 7 | Partially covers 1.1-UNIT-018 (correctness only) |
| `streak.test.ts` case 20 | 6 dates with gap, 3-day current run | Reinforces 1.1-UNIT-017 |
| `routes.test.ts` describe `1.1-API-009b` | Full 5-step validation precedence chain (both route families) | Exceeds the P0 requirement; provides comprehensive precedence pin |
| `web/src/App.test.tsx` | `<App />` renders without crashing | Covers AC 1.1.1 web scaffold smoke (not in named scenario catalogue) |
| `dates.test.ts` `isConsecutive` helpers | 4 tests for consecutive date detection | Infrastructure coverage for domain internals |

---

### AC 1.1.1 Scaffold Coverage — Manual/Holistic Verification

**AC 1.1.1** (monorepo scaffold, TypeScript strict, `@contract` alias, web smoke) has no named test scenario in the oracle catalogue. The test design deliberately assigned scaffold verification to manual/build-time checks rather than persistent automated tests. This is an intentional absence from the *named oracle* — it does **not** create a P0 coverage gap.

**What is verified automatically:**
- `npm test` runs both workspaces in a single command — the 68 passing tests reported here demonstrate this
- `@contract` alias resolution is enforced by TypeScript strict build (`verbatimModuleSyntax` ensures `web/` can only use type-only imports; compiler rejects violations at build time)
- `web/src/App.test.tsx` confirms the React app renders without crashing (listed as "other" in the test level breakdown; 0 named scenarios assigned)

**What requires manual verification (SM-1/SM-2 in test design):**
- Dev server startup (`npm run dev`)
- Production build + static serving (`npm run build && npm start`)
- Exact pinned package versions

**Verdict on AC 1.1.1:** Qualitatively satisfied by build-system enforcement + TypeScript strict + web smoke test. Manual verification per the SM-1/SM-2 smoke checklist is the appropriate assurance vehicle for the remaining items. The scaffold AC is excluded from the named scenario oracle by design and does not affect the gate score in either direction.

---

### Coverage Heuristics

#### Endpoint Coverage

All 5 API routes are exercised:

| Endpoint | Tests | Status |
|----------|-------|--------|
| `GET /api/habits?timezone=` | 1.1-API-007, 1.1-API-011, 1.1-API-013, 1.1-API-010 | ✅ Covered |
| `POST /api/habits` | 1.1-API-001 (via createHabit helper), 1.1-API-013 | ✅ Covered |
| `POST /api/habits/:id/checkins` | 1.1-API-001/002/003/004/005/008/009/010/011 | ✅ Covered |
| `DELETE /api/habits/:id/checkins/:date` | 1.1-API-002/005/006/008/009/010 | ✅ Covered |
| Catch-all (unmatched) | 1.1-API-009 (`NOT_FOUND`) | ✅ Covered |

**Endpoint gaps:** 0

#### Auth/Authz Negative-Path Gaps

No auth/authz in this system by design (PRD §5: single local user, no accounts). N/A.

**Auth negative-path gaps:** 0

#### Error-Path Coverage

All 10 fixed error codes exercised:

| Error Code | Test | Status |
|-----------|------|--------|
| `INVALID_TIMEZONE` | 1.1-API-008 | ✅ |
| `INVALID_DATE` | 1.1-API-014 | ✅ |
| `DATE_OUT_OF_WINDOW` | 1.1-API-002 | ✅ |
| `NAME_REQUIRED` | 1.1-API-013 | ✅ |
| `NAME_TOO_LONG` | 1.1-API-013 | ✅ |
| `EMOJI_TOO_LONG` | 1.1-API-013 | ✅ |
| `HABIT_NOT_FOUND` | 1.1-API-009 | ✅ |
| `INVALID_BODY` | 1.1-API-009 | ✅ |
| `NOT_FOUND` | 1.1-API-009 | ✅ |
| `INTERNAL` | Not directly triggered — intentional (only genuine 500 faults; no malformed input produces 5xx) | ✅ NFR-4 validated by full negative suite |

**Happy-path-only gaps:** 0

---

### Gap Analysis

#### Critical Gaps (BLOCKER) ❌

**0 critical P0 gaps.** No blocking issues.

---

#### High Priority Gaps (Address Before Merge) ⚠️

**0 high P1 gaps (no uncovered P1 scenarios).** One P1 scenario is PARTIAL:

##### 1.1-UNIT-018: 1,000+ consecutive dates, sane duration — PARTIAL (P1) [Risk R13, score 2]

- **Current Coverage:** PARTIAL — 7-day run test proves correctness; 1,000+ stress/duration assertion absent
- **Missing Test:** Stress test with ≥1,000 consecutive dates asserting both `{ state: 'active', length: 1000 }` and sub-50ms execution time
- **Risk impact:** Low — R13 scores 2 (probability 1 × impact 2). NFR-1 performance threshold is "no perceptible latency" on a local machine; the pure `O(n)` traversal over 1,000 dates takes microseconds in Node.js. Actual performance risk is minimal.
- **Recommend:** Add `1.1-UNIT-018` to `streak.test.ts` — estimated effort: ~15 minutes. Promotes P1 to FULL and resolves the gate to PASS.

---

#### Medium Priority Gaps (Nightly Improvement)

**0 uncovered P2 scenarios.**

---

#### Low Priority Gaps

**0 P3 scenarios in scope.**

---

### Quality Assessment

**No test quality issues detected.** All 68 tests (67 API/unit + 1 web) pass. No skipped, pending, or fixme tests observed.

| Observation | Status |
|-------------|--------|
| All describe blocks use named test IDs matching the test design catalogue | ✅ |
| No `.only` or `.skip` modifiers on main | ✅ |
| Clock discipline: `new Date()` argless only at composition root | ✅ |
| Domain tests: no mocks, plain-data only, no shell imports | ✅ |
| API tests: `:memory:` SQLite, fake clock, no real network/disk | ✅ |
| UTC quirk documented: `UTC` added to `Intl.supportedValuesOf` set (V8/ICU 77.1 omission) | ✅ |

---

### Duplicate Coverage Analysis

#### Acceptable Overlap (Defense in Depth)

- **R1 near-midnight**: Covered at domain level (`1.1-UNIT-006`: calendar-day boundary math) AND API level (`1.1-API-003`: near-midnight race with fake server clock). Distinct failure modes; overlap is intentional per test design strategy.
- **R3 state machine**: Domain unit tests (cases 7–15) cover pure state transitions; `1.1-API-011` covers the full-stack midnight materialization. Both needed: unit catches logic bugs, API catches clock discipline bugs.
- **R5 undo**: Domain unit (case 15) covers fallback semantics; `1.1-API-005` covers the undo-after-midnight scenario through HTTP. Justifiable overlap.

#### Unacceptable Duplication

None identified.

---

### Coverage by Test Level

| Test Level | Tests | Criteria Covered (Story 1.1) | Notes |
| ---------- | ----- | ---------------------------- | ----- |
| E2E        | 0     | 0                            | Explicitly excluded by test design (no browser E2E for MVP) |
| API        | 31    | 15                           | routes.test.ts — 10 P0 + 4 P1 + 1 P2 API-level scenarios |
| Component  | 0     | 0                            | Stories 1.3/1.4 scope; not yet implemented |
| Unit       | 36    | 20                           | streak.test.ts (20 cases) + dates.test.ts (16 sub-cases) — all 20 unit-level scenarios |
| Other      | 1     | 0                            | App.test.tsx (not a named scenario; AC 1.1.1 scaffold smoke) |
| **Total**  | **68** | **34 of 35 fully covered** | |

> **Count derivation:** routes.test.ts has 31 `it` blocks (API level); streak.test.ts has 20 and dates.test.ts has 16 (unit level); App.test.tsx has 1 (other). Total = 31 + 36 + 1 = 68. Unit is the larger bucket (36 > 31).

---

## PHASE 2: QUALITY GATE DECISION

### Evidence Summary

#### Test Execution

- **Total Tests (Story 1.1):** 68 (67 API/domain + 1 web)
- **Passed:** 68 (100%)
- **Failed:** 0
- **Skipped:** 0
- **Test Results Source:** Implementation complete as of 2026-07-05; dev agent record confirms "all 67 API tests and 1 web test pass"

#### Requirements Coverage (Phase 1)

- **P0 Scenarios:** 25/25 covered (100%)
- **P1 Scenarios:** 8/9 fully covered, 1 partially (89%)
- **P2 Scenarios:** 1/1 covered (100%)
- **Overall:** 34/35 fully covered (97%)

#### Non-Functional Requirements (Story 1.1 scope)

| NFR | Status | Evidence |
|-----|--------|---------|
| NFR-1 Performance | NOT_ASSESSED | `1.1-UNIT-018` stress test absent; qualitative: pure O(n) function trivially fast for single-user |
| NFR-2 Accessibility | NOT_ASSESSED (deferred to Stories 1.3/1.4) | AC 1.1.1 web scaffold only; no UI states implemented yet |
| NFR-3 Privacy/local-first | PASS | No CORS middleware; stderr-only logging; no network calls; all verified in routes |
| NFR-4 Robustness (never 5xx) | PASS | 1.1-API-008/009/014 negative suite: all malformed inputs return 400-class; no 5xx produced |
| NFR-5 Determinism/testability | PASS | Full domain matrix; clock read pinned (1.1-API-010); no argless `new Date()` in domain (verified by import fence + TypeScript strict build) |

---

### Decision Criteria Evaluation

#### P0 Criteria (Must ALL Pass)

| Criterion             | Threshold | Actual | Status    |
| --------------------- | --------- | ------ | --------- |
| P0 Coverage           | 100%      | 100%   | ✅ MET    |
| P0 Test Pass Rate     | 100%      | 100%   | ✅ MET    |
| Security Issues       | 0         | 0      | ✅ MET    |
| Critical NFR Failures | 0         | 0      | ✅ MET    |
| Flaky Tests           | 0         | 0      | ✅ MET    |

**P0 Evaluation: ✅ ALL PASS**

---

#### P1 Criteria

| Criterion              | PASS Threshold | Min Threshold | Actual | Status       |
| ---------------------- | -------------- | ------------- | ------ | ------------ |
| P1 Coverage (fully)    | ≥90%           | ≥80%          | 89%    | ⚠️ PARTIAL   |
| P1 Test Pass Rate      | ≥90%           | ≥80%          | 100%   | ✅ MET       |
| Overall Coverage       | ≥80%           | ≥80%          | 97%    | ✅ MET       |
| Overall Test Pass Rate | ≥80%           | ≥80%          | 100%   | ✅ MET       |

**P1 Evaluation: ⚠️ PARTIAL** — P1 coverage at 89% falls in the 80–89% CONCERNS band. The shortfall is one partial scenario (1.1-UNIT-018: stress/duration assertion for 1,000+ consecutive dates).

---

#### P2/P3 Criteria (Informational)

| Criterion         | Actual | Notes                        |
| ----------------- | ------ | ---------------------------- |
| P2 Coverage       | 100%   | 1/1 fully covered; no issues |
| P3 Scenarios      | N/A    | 0 P3 scenarios in scope      |

---

### GATE DECISION: CONCERNS ⚠️

---

### Rationale

All P0 criteria are fully met: 25/25 P0 test scenarios pass at 100% coverage, the full error contract is exercised (all 10 error codes), no 5xx under malformed input, and clock discipline is pinned by a tick-counter test. The core product promise — that `computeStreak` is honest, deterministic, and timezone-correct — is comprehensively evidenced.

P1 coverage reaches 89%, falling one percentage point below the 90% PASS threshold. The sole gap is `1.1-UNIT-018` ("1,000+ consecutive dates: correct length, sane duration"), which is PARTIAL: a 7-day run case proves the algorithm traverses multi-day history correctly, but the 1,000+ stress/duration assertion is absent. This gap maps to Risk R13 (NFR-1 performance, score 2 — probability 1 × impact 2), the lowest-risk entry in the register.

The residual risk is very low: `computeStreak` is a pure O(n) array walk with no database calls, no I/O, and no external dependencies. On Node.js 24, 1,000 date comparisons complete in sub-millisecond time. The missing test is a documentation/assurance gap, not a likely production failure.

**Decision: CONCERNS** — proceed to review with the explicit remediation ticket below. This is one 15-minute test away from PASS.

---

### Residual Risks

1. **1.1-UNIT-018 — Performance dimension of streak computation not stress-tested**
   - **Priority:** P1
   - **Probability:** Low (1)
   - **Impact:** Low (2)
   - **Risk Score:** 2
   - **Mitigation:** The 7-day case validates correctness; `computeStreak` has no I/O, so performance degradation at this scale is structurally improbable. NFR-1's "no perceptible latency" clause is qualitatively satisfied.
   - **Remediation:** Add one test case to `api/src/domain/streak.test.ts` generating 1,000 consecutive dates and asserting `{ state: 'active', length: 1000 }` (plus optional duration assertion). Target: Story 1.2 sprint.

**Overall Residual Risk: LOW**

---

### Critical Issues

| Priority | Issue | Description | Owner | Due | Status |
|----------|-------|-------------|-------|-----|--------|
| P1 | Missing `1.1-UNIT-018` stress test | 1,000+ consecutive dates: correctness and duration assertion absent | Story 1.2 dev | Story 1.2 merge | OPEN |

---

### Gate Recommendations

#### Immediate Actions (Before PR Review)

1. **Add `1.1-UNIT-018` to `streak.test.ts`** — Generate 1,000 consecutive dates ending today; assert `{ state: 'active', length: 1000 }`. Optionally: assert execution time < 50ms. Estimated effort: ~15 minutes. This resolves the gate to PASS.

#### Short-term Actions (Story 1.2 Sprint)

1. **Confirm NFR-1 threshold** — Decide whether to adopt the suggested `computeStreak < 5ms` bench as a formal target, or accept manual SM-3 smoke as sufficient validation (per the test design's open question).
2. **1.2-UNIT-001 (web unit)** — Implement `todayLocalDate(timezone, now)` and its unit test in `web/src/api/`. This is a P0 gap in the overall Epic 1 gate (out of Story 1.1 scope, counted separately).
3. **Run `bmad-testarch-nfr`** after Story 1.4 to turn NFR Planning table entries into PASS/CONCERNS/FAIL with evidence artifacts.

#### Long-term Actions (Epic Close)

1. **Re-run `bmad-testarch-trace`** at Epic 1 close for the full P0/P1/P2 + P0 from Stories 1.2–1.4.
2. **Run SM-2 manual smoke** on the built app before epic close.

---

### Next Steps

**Immediate (next 24 hours):**
1. Add `1.1-UNIT-018` stress test — resolves CONCERNS → PASS
2. Verify `npm test` still passes with the new case

**Story 1.2 sprint:**
1. Implement `todayLocalDate` web unit and `1.2-UNIT-001` (P0 for Epic 1 gate)
2. Build check-in UI and component tests (1.3-COMP-001/002/003 P0)

**Stakeholder communication:**
- PM/SM: CONCERNS gate; one low-risk gap; story 1.1 core is production-quality; gap is a 15-minute test addition
- DEV lead: add `1.1-UNIT-018` to `streak.test.ts` before Story 1.2 merge

---

## Related Artifacts

- **Story File:** `_bmad-output/implementation-artifacts/1-1-streak-core-vertical-slice-with-project-scaffold.md`
- **Test Design:** `_bmad-output/test-artifacts/test-design-epic-1.md`
- **PRD:** `_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md`
- **Architecture:** `_bmad-output/planning-artifacts/architecture/architecture-bmad-habit-demo-2026-07-05/ARCHITECTURE-SPINE.md`
- **Test Files:** `api/src/domain/streak.test.ts`, `api/src/domain/dates.test.ts`, `api/src/http/routes.test.ts`, `web/src/App.test.tsx`
- **Gate JSON:** `_bmad-output/test-artifacts/traceability/gate-decision.json`
- **Trace Summary:** `_bmad-output/test-artifacts/traceability/e2e-trace-summary.json`

---

## Sign-Off

**Phase 1 — Traceability Assessment:**

- Overall Coverage: 97% (34/35 scenarios)
- P0 Coverage: 100% ✅ MET
- P1 Coverage: 89% ⚠️ PARTIAL (target 90%)
- P2 Coverage: 100% ✅ MET
- Critical Gaps: 0
- High Priority Gaps: 0 uncovered P1 (1 partial)

**Phase 2 — Gate Decision:**

- **Decision: CONCERNS** ⚠️
- **P0 Evaluation:** ✅ ALL PASS
- **P1 Evaluation:** ⚠️ PARTIAL (89% vs 90% target; single partial scenario)

**Overall Status: CONCERNS ⚠️**

**Next Steps:**
- If CONCERNS ⚠️: Add `1.1-UNIT-018` (15-minute task) → re-evaluate → expected PASS. Story 1.1 is otherwise production-quality.

**Generated:** 2026-07-05
**Workflow:** testarch-trace v4.0 (BMad TEA — Story gate)
**Evaluator:** Murat (Master Test Architect, BMad TEA)

---

<!-- Powered by BMAD-CORE™ -->
