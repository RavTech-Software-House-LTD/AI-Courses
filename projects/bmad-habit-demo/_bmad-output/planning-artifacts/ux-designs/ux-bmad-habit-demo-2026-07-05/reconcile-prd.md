---
title: "Reconciliation: PRD → UX spines (bmad-habit-demo)"
source: _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md
spines:
  - DESIGN.md
  - EXPERIENCE.md
date: 2026-07-05
---

# Reconciliation: PRD → UX Spines

**Source:** `_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md`
**Spines:** `DESIGN.md` (how it looks), `EXPERIENCE.md` (how it works)
**Date:** 2026-07-05

**Verdict:** The spines carry the PRD faithfully — every journey, streak-state presentation rule, tone mandate, and both delegated Open Questions are resolved in place; one minor directive is dropped (max-name-length validation presentation) and one minor scope-language conflict exists (milestones described as "Rejected" where the PRD tags them stretch/deferred).

Glossary check: EXPERIENCE.md uses PRD §3 terms verbatim — no "task"/"goal"/"chore" synonyms anywhere; "Current Streak" appears as the glossary term wherever counts are discussed, with bare "streak"/"count" confined to user-facing microcopy. UJ names match verbatim in Key Flows (Flow 1/2/3 headings).

## Carried

| # | Source directive | Where in spine |
|---|---|---|
| 1 | UJ-1 evening At Risk check-in, amber hollow flame, "Check in to keep your 12-day streak", tap → solid 13, <5s; near-midnight edge credited to user's day | EXPERIENCE — Key Flows, Flow 1 (incl. Edge + Failure) |
| 2 | UJ-2 add habit with Emoji, grey dash Not Started, no zero-shaming | EXPERIENCE — Key Flows, Flow 2 |
| 3 | UJ-3 undo mis-tap, no confirmation, row returns to prior state, yesterday's run undamaged; pre-midnight Undo edge | EXPERIENCE — Key Flows, Flow 3 (incl. Edge) |
| 4 | FR-1 empty/whitespace name rejected as validation error | EXPERIENCE — Component Patterns (add-composer); Microcopy registry (`composer.error.name`) |
| 5 | FR-1 Emoji optional, free-text, no picker | EXPERIENCE — Microcopy registry (`composer.emoji.placeholder`); DESIGN — Components (add-composer) |
| 6 | FR-1 new Habit renders Not Started grey dash, never a zero | EXPERIENCE — Component Patterns (add-composer); Key Flows Flow 2 |
| 7 | FR-2 rename leaves Completions / Current Streak / Streak State untouched | EXPERIENCE — Component Patterns (row-menu) |
| 8 | FR-3 Archive: immediate, no confirmation dialog, leaves Daily List | EXPERIENCE — Component Patterns (row-menu); Microcopy (`menu.archive`) |
| 9 | FR-4 Unarchive restores with server-recomputed streak, honestly reflecting elapsed days | EXPERIENCE — Information Architecture + Component Patterns (archived-disclosure) |
| 10 | FR-5 Emoji before name; name-only when absent, no placeholder glyph | DESIGN — Components (habit-row anatomy: "emoji (when present) + name") |
| 11 | FR-6 Daily List is the only screen; no detail screens | EXPERIENCE — Information Architecture ("One screen… no routes and no modals") |
| 12 | FR-6 stable row order; check-in never reshuffles the list | EXPERIENCE — IA Row ordering; Component Patterns (habit-row: "Never reorders on interaction") |
| 13 | FR-6 / NFR-2 row accommodates 4-digit Current Streak | DESIGN — habit-row trailing reserve + Do's/Don'ts; EXPERIENCE — Accessibility Floor |
| 14 | FR-6 empty state teaches the mechanic in one sentence | EXPERIENCE — Microcopy (`empty.list`); State Patterns (Empty) |
| 15 | FR-7 / FR-18 write response carries `{state, length}`, rendered in the same interaction, no refresh; At Risk n → Active n+1; fresh runs start at 1 | EXPERIENCE — Streak State Presentation (Transitions); Interaction Primitives |
| 16 | FR-8 UI framing: second tap is Undo, not a duplicate Check-in; double-tap hygiene | EXPERIENCE — Component Patterns (habit-row toggle); State Patterns (Write in flight) |
| 17 | FR-9 Undo: single tap, no confirmation, only today undoable, state falls back to what remaining Completions imply; re-tap re-records (toggle) | EXPERIENCE — Component Patterns (habit-row); Streak State Presentation (Transitions); Key Flows Flow 3 |
| 18 | FR-10 UI never offers a yesterday Check-in | EXPERIENCE — structurally enforced: the only write affordance is tap-today toggle (Interaction Primitives; text entry only in composer/rename) |
| 19 | FR-11 / §5 client never re-derives or caches streaks; renders server truth only | EXPERIENCE — Foundation; Interaction Primitives (Banned: "client-side streak math", "optimistic streak rendering") |
| 20 | FR-12 / FR-13 / FR-22 / §4.3 Notes: IANA Timezone auto-detected via `Intl`, sent on every request, no settings or override UI | EXPERIENCE — Foundation ("no settings surface of any kind") |
| 21 | FR-14 Active presentation: solid flame + count = run ending today | EXPERIENCE — Streak State Presentation table; DESIGN — streak-display |
| 22 | FR-15 At Risk: hollow amber flame, count = run ending yesterday, same number as yesterday's Active (only glyph and copy change), encouraging copy | EXPERIENCE — Streak State Presentation table + `state.at-risk` |
| 23 | FR-16 Broken: leads with restart action, quiet secondary zero, no guilt/alarm, break rule discoverable in copy | EXPERIENCE — `state.broken` + Inspiration (Wordle); DESIGN — Colors ("a fact, not a wound") |
| 24 | FR-17 Not Started: grey dash, never a zero | EXPERIENCE — Streak State Presentation table + `state.not-started`; DESIGN — streak-display |
| 25 | FR-19 / FR-20 midnight materializes on read; refetch on `visibilitychange`/focus; no timers or schedulers client-side | EXPERIENCE — Streak State Presentation (Transitions); State Patterns (Regained visibility / focus); Banned (timers/countdowns) |
| 26 | FR-21 calendar-day continuity (DST/leap/year) — server-owned | EXPERIENCE — correctly deferred: "Trigger (owned by server)" column; all streak math banned client-side |
| 27 | FR-23 / NFR-2 every Streak State legible by icon shape + color + text; grayscale-distinct | EXPERIENCE — Streak State Presentation + Accessibility Floor; DESIGN — streak-display ("Four silhouettes… distinct in grayscale") + Do's/Don'ts |
| 28 | §4.3 NFR "At Risk is designed first, not as a variant of Active — most-seen state" | EXPERIENCE — Streak State Presentation (verbatim bolded stance) |
| 29 | NFR-1 one-second legibility of "is my streak alive?" | EXPERIENCE — State Patterns (Cold load: no skeleton/spinner); DESIGN — Brand & Style + Typography (system stack rationale) |
| 30 | §5 tone mandates: no manufactured anxiety, no guilt modals, no red alarms, no variable rewards; At Risk reads as reassurance | DESIGN — Colors ("There is no red"), Brand & Style; EXPERIENCE — Voice and Tone; Interaction Primitives (Banned: "red anywhere") |
| 31 | §5 no notifications — the app never initiates contact | EXPERIENCE — Interaction Primitives (Banned: "notifications of any kind — the app never initiates contact") |
| 32 | §5 streaks private by design; nothing to game | EXPERIENCE — Inspiration & Anti-patterns (Snapchat and GitHub rejections) |
| 33 | §6.2 manual reorder stays deferred | EXPERIENCE — IA Row ordering ("Manual reorder stays deferred (PRD §6.2)") |
| 34 | Open Question 3 (row ordering) — delegated to UX | EXPERIENCE — IA Row ordering: resolved as stable creation order, At-Risk-first explicitly rejected with FR-6/FR-20 rationale; append-at-end and Unarchive-to-position specified |
| 35 | §3 Glossary vocabulary discipline | EXPERIENCE — header pledge ("Vocabulary is the PRD §3 Glossary, verbatim") and verified throughout (see Glossary check above) |

## Adapted

| # | Source directive | Change in spine |
|---|---|---|
| A1 | Open Question 2 (final microcopy, PRD §10.2): proposed set included "Streak ended" | EXPERIENCE — Microcopy registry resolves OQ2; Broken copy deliberately replaced with "Missed a day — tap to start a new streak", which better satisfies FR-16 (says *why* the streak ended and leads with the restart action). Within the delegation the PRD granted UX. "Done today" and "Check in to keep your {n}-day streak" kept as proposed. |
| A2 | FR-6 consequence: checked-in Habit "unmistakable at a glance (checkmark + dimmed row)" | DESIGN — habit-row: dimming realized as a token switch (name ink → ink-muted) plus `flame-tint` background, with opacity dimming explicitly banned (Do's/Don'ts) — deliberate mechanism change to preserve WCAG contrast while honoring the directive. |

## Dropped

| # | Source directive (with location) | Absence |
|---|---|---|
| D1 | PRD §4.1 FR-1, Consequences: "a practical maximum name length is enforced as a validation error, exact limit owned by architecture" | Neither spine defines the composer's presentation for an over-length name: the Microcopy registry (which declares "These strings are the contract") carries only the empty/whitespace error (`composer.error.name`), and the add-composer behavioral rules handle only the empty-name case. Minor — the limit is architecture-owned — but the UX surface for that validation error is unspecified. |

## Conflict

| # | Source (with location) | Spine contradiction |
|---|---|---|
| C1 | PRD §6.2: "**Milestone bolding (7/30/100)** and the **7-day dot strip** — tagged *stretch*: in only if trivially cheap once MVP is done, else future work"; badges/confetti are *deferred*, and the PRD reserves "rejected" for Backfill alone (§5: "rejected, not deferred") | EXPERIENCE — Inspiration & Anti-patterns: "Rejected — celebration chrome: no confetti, badges, or milestones (PRD §6.2)" hardens the PRD's stretch/deferred posture into a rejection, foreclosing the milestone-bolding stretch option the PRD kept open. (DESIGN Brand & Style's "no badge, no confetti" is fine as an MVP token statement.) Minor: fix is rewording to "out of MVP" rather than "Rejected". |
