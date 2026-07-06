---
title: "Reconciliation — Brief Addendum vs PRD + PRD Addendum"
source: _bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/addendum.md
targets:
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/addendum.md
created: 2026-07-05
---

# Reconciliation: Product-Brief Technical Addendum → PRD

## 1. Source Summary

The brief's technical addendum carries the mandated-to-become-FRs material in seven sections:

1. **Streak state machine** — 4 states (ACTIVE / AT_RISK / BROKEN / NOT_STARTED) with a strict evaluation order; 5 transitions (check-in from NOT_STARTED/BROKEN → ACTIVE(1); check-in from AT_RISK(n) → ACTIVE(n+1); undo(today) recompute-fallback; midnight ACTIVE → AT_RISK; midnight AT_RISK → BROKEN); no repair path; pure function `f(completionDates, ianaTz, now) → {state, length}`; calendar days not 24h windows; core invariant "recompute, don't adjust".
2. **Data model & API** — `UNIQUE(habit_id, local_date)` + `INSERT OR IGNORE`; write-time date stamping; undo = delete fact + recompute; one canonical server-side streak module; endpoint shapes; tz as explicit per-request parameter (query/GET, body/POST); `Intl` auto-detect, no settings screen; no caching; schedulerless; CSV-export free win.
3. **Edge-case inventory** — 12 rows with resolutions, plus a ~20-unit-test budget for Story 1.1.
4. **UI & state communication** — at-risk-first design, flame visual vocabulary, three-channel state legibility, same-number rule, microcopy set, single-screen daily list, checkmark+dim, toggle undo, quiet broken state, teaching empty state, 4-digit layout.
5. **Motivation & psychology stance** — loss aversion engine, identity evidence, no manufactured anxiety, fixed predictable rules (Wordle lesson) with the rule discoverable in UI copy, private-by-design streaks, tap-as-reward-loop.
6. **Deliberate cuts & extension points** — best-streak (top PRD-stage revisit candidate), grace tokens, weekly habits, perfect-day streak, backfill (rejected, not deferred), milestones/badges/confetti (milestone bolding tagged stretch), 7-day dot strip (stretch if trivial), heatmap, bounded challenges; 1-year and 10-year architecture bets.
7. **Resolved open questions** — 7 headless resolutions (same-number at-risk, tz travel, future-date rejection, no archive warning, 4-digit ceiling, visibilitychange rollover, best-streak deferred pending PRD revisit).

## 2. Coverage Check by Section

### 2.1 Streak State Machine → **fully covered**

| Source element | Landed in |
|---|---|
| Evaluation order (today → yesterday → any history → none) | prd.md §4.3 description (verbatim order); FR-14–FR-17 While-clauses are mutually exclusive and exhaustive |
| ACTIVE (run ending today) | FR-14 |
| AT_RISK (run ending yesterday; same number, labeled) | FR-15 |
| BROKEN (0; no repair path; exit only via fresh check-in at 1) | FR-16 |
| NOT_STARTED (grey dash, never zero) | FR-17 |
| check-in: NOT_STARTED/BROKEN → ACTIVE(1); AT_RISK(n) → ACTIVE(n+1), same interaction, no refresh | FR-18 + FR-7 (write response carries `{state, length}`) |
| undo(today): recompute-fallback to AT_RISK/BROKEN/NOT_STARTED; never damages yesterday-anchored run | FR-9 consequences |
| Midnight transitions on read only; no cron/timers; UI recompute on `visibilitychange` | FR-19 (materialize-on-read) + FR-20 (visibility) + FR-11 consequence (schedulerless) |
| `now` injectable, not ambient; tests as plain data | Glossary "Reference Time"; FR-11; NFR-5 |
| Calendar days, not 24h windows (23:59 / 00:01 = two days) | FR-21 |
| Returns `{state, length}`, never a bare number; UI never re-derives | FR-11 consequence + §5 "No client-side streak derivation" |
| "Recompute, don't adjust" | §1 Vision + FR-11 |

All 4 states and all 5 transitions are present as FRs. No gap.

### 2.2 Data Model & API → **fully covered** (in PRD addendum, correctly re-anchored to FR IDs)

Every bullet lands: UNIQUE constraint / `INSERT OR IGNORE` (→FR-8), write-time stamping + "day counts in the timezone you completed it in" + Strava/Apple-Watch rationale (→FR-13), undo-as-delete with no compensating arithmetic (→FR-9), single canonical `streak.ts` module (prd.md §9 + addendum, with the signature made explicit), API endpoint shapes incl. `DELETE .../:date` explicit-date guarantee, wire format + tz-as-explicit-param query/GET body/POST (→FR-12), `Intl` auto-detect / no settings screen (prd.md §4.3 Notes + Assumptions), no caching (→FR-11), schedulerless non-requirement (→FR-19), CSV free win (prd.md §6.2 + addendum).

- The source's conditional "`add bestStreak` if that lands in scope" is correctly resolved out of the API shape (stakeholder decision) and preserved as the revisit note in both §6.2 and the addendum cuts section. **Not a gap.**
- prd.md Open Question 1 (undo endpoint date bounds) is a legitimate *new* question raised on top of the source, not a contradiction of it.
- The source's phrase "stateless and testable" for tz-as-parameter is dropped as wording; the substance survives in FR-12 + NFR-5. Not counted as a gap.

### 2.3 Edge-Case Inventory → **fully covered; all 12 source rows present; mappings verified**

Source rows → PRD-addendum matrix rows: near-midnight (#1, "prioritize" preserved), DST spring/fall (split into #2/#3), travel (#4), double-tap race (#5), undo-after-midnight (#6), leap day + year boundary (split into #7/#8), invalid/deprecated tz (#9), future-dated check-in (#10), archive mid-streak (#12), never-completed (#13), app open across midnight (#14), clock tampering (unnumbered accepted-risk row → Assumptions Index — the known intentional decision). The matrix additionally derives rows #11 and #15–#20 from the state machine and cuts (backfill, sequential double check-in, the three transition cases, the two-consecutive-days case), landing exactly on the source's ~20-test budget (SM-1 cites the same matrix).

**FR-mapping audit (all 20 rows checked against FR text in prd.md):**

| Row | Mapping | Verdict |
|---|---|---|
| 1 | FR-7, FR-12, FR-13 | Correct — FR-7 consequence names the 23:59:58 case explicitly; FR-12 client-tz boundaries; FR-13 write-time stamping |
| 2, 3 | FR-21 | Correct — FR-21 consequences name 23h and 25h days |
| 4 | FR-13 | Correct — NY→Tokyo case in FR-13 consequence |
| 5, 15 | FR-8 | Correct — race + sequential no-op both in FR-8 consequences |
| 6 | FR-9 | Correct — explicit-date deletion in FR-9 consequence |
| 7, 8 | FR-21 | Correct — leap day and Dec 31→Jan 1 named in consequences |
| 9 | FR-22, NFR-4 | Correct mapping (see Gap G-1 on "deprecated") |
| 10, 11 | FR-10 | Correct — FR-10 covers both future-date and backfill rejection |
| 12 | FR-3, FR-4 | Correct — preservation + honest recompute on unarchive |
| 13 | FR-17 | Correct |
| 14 | FR-19, FR-20 | Correct |
| 16 | FR-15, FR-18 | Correct — n→n+1 appears in both |
| 17 | FR-16, FR-17, FR-18 | Correct — fresh run at 1 from Broken (FR-16) and Not Started (FR-17/FR-18) |
| 18, 19 | FR-19 (+FR-16 for 19) | Correct — materialize-on-read transitions |
| 20 | FR-21 | Correct |

**No incorrect FR mappings found.**

### 2.4 UI & State Communication → **fully covered**

At-risk-first (§4.3 feature NFR + addendum), flame vocabulary (addendum, anchored by FR-23's "visual vocabulary in addendum" pointer), three-channel legibility (FR-23 + NFR-2 + SM-3), same-number rule (FR-15 consequence), microcopy set (addendum + Open Question 2 hand-off to UX), single screen / one-second answer (FR-6 + NFR-1), checkmark+dim (FR-6), toggle undo today-only (FR-9), quiet Broken leading with restart (FR-16), teaching empty state (FR-6), 4-digit layout (FR-6 + NFR-2). The source's conditional best-streak subtext ("best was 30") is correctly deferred with the feature. See Gap G-2 for the one psychology-adjacent UI line without an FR anchor.

### 2.5 Motivation & Psychology → **fully covered**

Carried near-verbatim into the PRD addendum psychology section and load-bearing parts promoted into prd.md: loss aversion / something-at-stake (§2.1 JTBD), identity evidence (§2.1), no manufactured anxiety (§5 Non-Goals + SM-C1), fixed rules / no variable reward (§5), private-by-design (§5), tap-as-reward-loop (§4.2 description + FR-7/FR-18). The counter-metrics (SM-C1/SM-C2) go beyond the source in the right direction. One line partially unanchored — Gap G-2.

### 2.6 Deliberate Cuts & Extension Points → **covered; one internal inconsistency**

All ten cut items appear in prd.md §6.2 and the PRD addendum, including the Duolingo freeze-marking condition, the weekly-habit signature warning, backfill's rejected-not-deferred status (§5 + FR-10 + addendum's "no extension point is reserved"), the no-migration architecture bet, and the 1-year/10-year bets (Temporal-API single-file swap, clean JSON endpoint for any client). Best-streak's "top candidate for PRD-stage inclusion" was duly revisited at PRD stage and decided out by the stakeholder — the known intentional decision, not a gap. See Gap G-3 for the stretch-tag inconsistency.

### 2.7 Resolved Open Questions (7) → **all landed**

| Source resolution | Landed in |
|---|---|
| At-risk shows same number; glyph/copy only | FR-15 consequence |
| tz as explicit param (query/GET, body/POST) | FR-12 + PRD addendum API section |
| Reject future-dated check-ins with 400 | FR-10 |
| No archive warning modal | FR-3 consequence |
| Design row for 4 digits | FR-6 consequence + NFR-2 |
| Recompute on `visibilitychange` | FR-20 |
| Best-streak deferred; revisit at PRD | §6.2 — revisited and decided out (intentional) |

## 3. Gaps

### G-1 (LOW) — "Deprecated" timezone strings unspecified in FR-22

Source and matrix row #9 both say "Invalid/**deprecated** tz string → 400". FR-22 only defines behavior for a string that "is not a valid IANA Timezone identifier". Deprecated names (e.g. `US/Pacific`, `Asia/Calcutta`) are *valid* IANA identifiers via back-compat links, so FR-22 as written neither rejects nor explicitly accepts them — the matrix row's "Verifies FR-22" is a correct pointer for the invalid case but the deprecated case has no defined behavior. The never-5xx guarantee does cover it, and the ambiguity is inherited from the source's own wording, so severity is low. Suggested fix: one clause in FR-22 stating deprecated-but-linked IANA names are accepted and resolved (or explicitly rejected — either way, pinned).

### G-2 (LOW) — "Make the break rule discoverable in UI copy" has no FR anchor

The source's psychology stance mandates the break rule (miss a day → streak resets, no repair) be *discoverable in UI copy* (the Wordle lesson). The PRD addendum carries the sentence verbatim in the psychology section, but nothing testable requires it: FR-6's empty state teaches the *mechanic* ("do it daily, watch the streak grow"), not the break rule, and FR-16's copy consequences cover tone, not rule-disclosure. Severity low — the source itself placed this in the stance section rather than the mandated state-machine/edge-case material — but it is the one behavioral UI expectation from the source with no FR or consequence to verify against. Suggested fix: add a consequence under FR-6 or FR-16 (or hand explicitly to `bmad-ux` via Open Question 2).

### G-3 (LOW) — Stretch-tag inconsistency between prd.md §6.2 and PRD addendum

Source tags "milestone bolding" and the "7-day dot strip" as *stretch* (possibly in-MVP if trivial). prd.md §6.2 files both flatly under "Deferred (future work, not planned)" with no stretch qualifier, while the PRD addendum retains "milestone bolding tagged stretch" and "7-day dot strip — stretch if trivial". If hardening these to out-of-scope was a fence decision it isn't flagged as one (unlike best-streak, which carries an explicit stakeholder-decision note), and the two produced artifacts now disagree with each other. Suggested fix: pick one status and align both files.

### Non-gaps confirmed (intentional decisions honored correctly)

- Best-streak display out of MVP: `bestStreak` API field and "best was 30" subtext consistently removed from the operative sections and preserved only as revisit notes. Correct.
- Client clock tampering: accepted risk in prd.md Assumptions Index and the matrix's unnumbered row; not an FR. Correct.

## 4. Incorrect FR Mappings

None. All 20 matrix rows' "Verifies" columns were checked against the FR text in prd.md and each cited FR actually covers its edge case (detail table in §2.3). The only mapping-adjacent nuance is G-1's deprecated-tz sub-case, which is a wording gap in FR-22 itself, not a wrong pointer.

## 5. Verdict

The brief addendum's mandated content landed essentially in full: all 4 states, all 5 transitions, all 12 edge cases, the ~20-test budget, the data-model/API mandates, the UI vocabulary, and all 7 resolved open questions are traceable to FRs, NFRs, or the PRD addendum, and every FR mapping in the test matrix is correct. The three findings are all low-severity: one inherited wording ambiguity (deprecated tz), one unanchored UI-copy expectation (break-rule discoverability), and one internal stretch-tag inconsistency.
