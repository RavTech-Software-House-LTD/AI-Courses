---
title: "Reconciliation: brief.md vs PRD + addendum"
source: "_bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/brief.md"
targets:
  - prd.md
  - addendum.md
created: 2026-07-05
---

# Reconciliation — Product Brief vs PRD + Addendum

## 1. Source Summary

The brief defines a single-user, local-first habit tracker whose flagship is **streak correctness**: streaks are never stored or incremented, only recomputed by one pure function `f(completionDates, ianaTimezone, now) → {state, length}` ("recompute, don't adjust"). Key content: (a) problem framing — loss aversion works only while the number is trustworthy; midnight/DST/travel boundaries are where popular products fail; (b) a one-list UI with four streak states (Not Started / Active / At Risk / Broken), each legible by icon + color + text, with a specific emotional tone per state (no zero-shaming, encouraging At-Risk copy, quiet Broken state, no guilt modals); (c) a flagship-requirement section with the exact streak definition and an eight-item edge-case list elevated to requirement status; (d) scope fence (Habit CRUD, daily check-in/undo, streaks in; a named deferred list; backfill rejected outright; client clock trusted as accepted risk); (e) fixed tech constraints (React+Vite/Vitest, Node+Express, better-sqlite3, npm-workspaces monorepo, one pure server-side streak module, injectable clock, no ambient `new Date()`); (f) success criteria (~20-test edge matrix, manual smoke, Story 1.1 vertical slice, at-a-glance legibility as accessibility); (g) a vision section naming likely future asks (weekly habits, grace days), the Temporal-API isolation bet, the any-client JSON endpoint, and three permanent invariants ("private by design, honest rules, recompute don't adjust").

## 2. Coverage Trace

| Brief item | Where covered | Status |
|---|---|---|
| Local-first, one person, one device, no accounts/social/cloud | PRD §1, §5 | Covered |
| Single SQLite file | PRD §1 ("single local database file") + §9 | Covered (depth in §9/addendum per intentional decision) |
| Streak correctness as flagship; "recompute, don't adjust" | PRD §1, FR-11 | Covered (near-verbatim) |
| Problem: loss aversion + trust; "one wrongly broken streak → stops using it" | PRD §1, §2.1 (JTBD), addendum Motivation stance | Covered |
| "Engineering honesty, not market gap" stakes [ASSUMPTION] | PRD §11 (personal tool / pipeline demo, not commercial) | Covered |
| One-list UI; row = emoji + name + streak + state | FR-6, Glossary "Daily List" | Covered |
| Tap to check in, streak updates same interaction | FR-7, FR-18 | Covered |
| Tap again to undo — today only, instant, no confirmation | FR-9, §4.2 description ("instant, single-tap, modal-free") | Covered |
| "Is my streak alive?" within one second | NFR-1, SM-3, addendum UI section | Covered |
| Four states, icon + color + text, never color alone | FR-23, NFR-2, addendum visual vocabulary | Covered |
| Not Started: grey dash, no zero-shaming | FR-17 | Covered |
| Active: count = run ending today | FR-14; addendum "count never silently includes today" | Covered |
| At Risk: most-seen state, run ending yesterday labeled as such, encouraging copy | FR-15, §4.3 feature NFR ("designed first"), addendum microcopy | Covered |
| Broken: honest reset to 0, leads with restart, no guilt modals | FR-16, §5 "no manufactured anxiety", addendum | Covered |
| Pure derived value, never stored/incremented | FR-11, Glossary "Current Streak" | Covered |
| Completions are facts, unique per (habit, local date), write-time stamping, history never reinterpreted | FR-8, FR-13, Glossary "Completion", addendum data model | Covered |
| Time as input: injectable clock + explicit IANA tz, deterministic, plain-data tests | NFR-5, Glossary "Reference Time", FR-11 | Covered |
| Streak definition: consecutive local dates ending today **or yesterday** | Glossary "Current Streak", FR-14–FR-17, §4.3 evaluation order | Covered |
| Day boundaries in user's IANA tz, never server locale; client auto-detects per request; no settings screen | FR-12, §4.3 Notes, addendum wire format | Covered |
| Same-day counts once, enforced at DB layer | FR-8, addendum (`UNIQUE` + `INSERT OR IGNORE`) | Covered |
| Edge cases as requirements: near midnight / DST ×2 / travel / leap day / year boundary / undo after midnight / invalid tz / future-dated | FR-7+12+13, FR-21, FR-13, FR-9, FR-22, FR-10; addendum matrix rows 1–11 | Covered — all eight mapped |
| Evening once-a-day usage; At Risk is what the user sees | §2.1 contextual JTBD, UJ-1, §11 | Covered |
| Streaks private by design; metric *is* the behavior, no gaming incentive | §5, addendum psychology stance | Covered |
| Secondary consumers: downstream BMAD workflows | §0, §2.1 builder's job | Covered |
| In-scope fence: Habit CRUD (name + optional emoji, reversible archive, no warning modal), check-in/undo, streaks | §6.1, FR-1–FR-10 (PRD adds explicit unarchive FR-4 — expansion of "reversible", not a gap) | Covered |
| Out/deferred list: reminders, weekly stats, charts/heatmaps, sharing, multi-user, auth, mobile, grace/freeze, weekly cadence, perfect-day, milestones, CSV export | §6.2, addendum Deliberate Cuts | Covered |
| Best-streak deferred, revisit at PRD | §6.2 — resolved: stays out (known intentional stakeholder decision) | Covered (intentional) |
| Backfill rejected, not deferred | §5, FR-10, Glossary "Backfill", addendum ("no extension point reserved") | Covered |
| Data model absorbs deferred items without migration (deliberate architecture bet) | §6.2 preamble, addendum Deliberate Cuts | Covered |
| Accepted risk: client clock/tz trusted | §11 Assumptions Index, addendum matrix last row | Covered |
| Tech constraints: React+Vite/Vitest, Node+Express, better-sqlite3, npm-workspaces `api/`+`web/` | §9 | Covered (brief-depth; intentional) |
| One pure server-side streak module; no `new Date()` in domain code; client never re-derives | §9, NFR-5, §5 "No client-side streak derivation" | Covered |
| Success: ~20-test matrix green; manual smoke; Story 1.1 vertical slice; legibility as accessibility | SM-1, SM-2, §6.1 story-shaping constraint, SM-3/NFR-2 | Covered |
| Vision: weekly habits + grace days as likely asks; Temporal-API one-file swap; any-client JSON endpoint (e-ink) | Addendum "Deliberate Cuts & Extension Points" (1-year / 10-year bets) | Covered |
| Vision invariants: "private by design, honest rules, recompute don't adjust" | Distributed: §1, §5 | Partially covered — see Gap G-2 |
| "No market moat is claimed — deliberately small" | §2.1 ("deliberately small product") — implicit only | Partially covered — see Gap G-1 |

PRD additions relative to the brief (not gaps; noted for trace completeness): FR-20 recompute on `visibilitychange`; explicit unarchive (FR-4); rename preserves streak byte-identically (FR-2); counter-metrics SM-C1/SM-C2; English-only copy assumption; emoji-as-free-text assumption; Open Questions 1–2. All are consistent elaborations of the brief.

## 3. Gaps

### High

None found.

### Medium

None found.

### Low

- **G-1 — "No market moat is claimed" anti-positioning dropped as an explicit statement.** Brief §"What Makes This Different" opens with a deliberate modesty stance: the differentiator is correctness-as-requirement, *not* market positioning. The PRD carries "deliberately small product" (§2.1) and non-commercial stakes (§11) but never states the no-moat stance itself. Risk is minor: a downstream reader (e.g. a UX or epics pass) could inflate the product's positioning. Suggested fix: one clause in PRD §1 or §11.
- **G-2 — The Vision's "what does not change" invariant triad is distributed, not restated.** Brief closes by naming three things that survive any future growth: private by design, honest rules, "recompute, don't adjust." Each appears individually in the PRD (§1, §5), and permanence is explicit for local-first ("a product decision, not a milestone") and backfill ("will not be added later"), but the triad is never presented as a single set of enduring invariants for `bmad-architecture` to protect while absorbing the §6.2 extension points. Suggested fix: one line in addendum "Deliberate Cuts & Extension Points."
- **G-3 — "Loss aversion doing *gentle*, useful work" tonal qualifier softened.** The brief's problem statement stresses gentleness — loss aversion harnessed without pressure. The PRD keeps the mechanism (loss aversion, §2.1; anti-anxiety stance, §5/SM-C1; addendum psychology section) and the per-state tone rules, so the substance survives; only the single framing adjective is not carried. Cosmetic.

## 4. Contradictions

None found. Specifically checked and consistent: streak definition ("today or yesterday" clause), all four state definitions and lengths, undo-after-midnight semantics (brief edge case ↔ FR-9 explicit-date delete ↔ Open Question 1, which fixes observable behavior either way), archive-without-confirmation, no-settings-screen timezone handling, DB-layer idempotency, backfill rejection, best-streak exclusion (intentional), and the Story 1.1 vertical-slice constraint.

## 5. Verdict

The PRD + addendum trace the brief essentially completely — every functional requirement, edge case, scope decision, constraint, and success criterion is carried, and the qualitative/tonal material (state-by-state emotional design, anti-anxiety ethics, privacy stance, motivation psychology) survives unusually well thanks to the addendum's UI and psychology sections. The three findings are low-severity framing omissions, none blocking downstream work.
