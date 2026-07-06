---
title: "Reconciliation — PRD Addendum → UX Spines"
source: _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/addendum.md
spines:
  - DESIGN.md
  - EXPERIENCE.md
date: 2026-07-05
---

# Reconciliation: PRD Addendum → UX Spines

**Source:** `_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/addendum.md` (sections "UI & State Communication (for bmad-ux)" and "Motivation & Psychology Stance"; architecture-owned sections included only where they constrain the UI).
**Spines:** `DESIGN.md`, `EXPERIENCE.md` (this directory).
**Date:** 2026-07-05

**Verdict:** Full coverage — every UX-relevant directive and qualitative idea in the addendum is Carried (24) or deliberately Adapted (3, all microcopy wording the addendum itself assigns to UX via PRD Open Question 2); nothing Dropped, no Conflicts.

## Carried (24)

| # | Source directive / idea | Where in the spines (section) |
|---|---|---|
| 1 | Design At Risk first, not as a variant of Active (FR-15) | EXPERIENCE.md § Streak State Presentation — "At Risk is designed first, not as an Active variant" |
| 2 | Visual vocabulary: Active = solid flame + count; At Risk = amber hollow flame + count; Broken = grey 0; Not Started = grey dash | DESIGN.md § Components (streak-display) + frontmatter tokens; EXPERIENCE.md § Streak State Presentation table |
| 3 | Color never the only channel — icon shape + text label per state (FR-23), a requirement not polish | DESIGN.md § Components (streak-display, "four silhouettes… distinct in grayscale") + § Do's and Don'ts; EXPERIENCE.md § Accessibility Floor |
| 4 | Count never silently includes today: Active = run ending today; At Risk = run ending yesterday, labeled so — same number, only glyph and copy change (FR-15) | EXPERIENCE.md § Streak State Presentation ("Count semantics" column, verbatim intent) |
| 5 | Break rule discoverable in the UI, never learned by surprise (FR-16, Wordle lesson) | EXPERIENCE.md § Voice and Tone + § Inspiration & Anti-patterns ("Lifted from Wordle") |
| 6 | Row ordering: stable creation order for MVP; At-Risk-first was UX's call (OQ3); check-in never reshuffles mid-interaction (FR-6) | EXPERIENCE.md § Information Architecture (resolves OQ3 as delegated: creation order kept, At-Risk-first rejected with rationale) + § Component Patterns (habit-row: "Never reorders on interaction") |
| 7 | Everything on the Daily List rows (emoji + name + streak + state); no detail screens (FR-6) | EXPERIENCE.md § Information Architecture ("One screen — the Daily List… no routes and no modals") + habit-row anatomy |
| 8 | Answer "is my streak alive?" within one second of page load (NFR-1) | DESIGN.md § Typography (system fonts for zero fetch latency, NFR-1); EXPERIENCE.md § State Patterns (Cold load: render directly, no skeleton) |
| 9 | Today's checked state unmistakable at a glance: checkmark + dimmed row (FR-6) | DESIGN.md § Components (check-indicator — "the FR-6 'unmistakable at a glance' mark"; habit-row done-background + done-name-color, dimmed by token not opacity) |
| 10 | Undo affordance: tap a done habit to toggle off — instant, no modal; re-tap restores; only today undoable (FR-9) | EXPERIENCE.md § Component Patterns (habit-row toggle) + § Interaction Primitives + § Key Flows (Flow 3, incl. undo-by-explicit-date edge) |
| 11 | Broken leads with the restart action; the zero secondary and quiet — no "YOU LOST YOUR STREAK" modal (FR-16) | EXPERIENCE.md § Voice and Tone + Microcopy registry (state.broken); DESIGN.md § Brand & Style ("quiet, not punished") + § Do's and Don'ts |
| 12 | Design the row layout for 4 digits so a 1000-day streak doesn't break the UI (NFR-2) | DESIGN.md § Typography (tabular numerals) + § Components (habit-row reserves trailing width) + § Do's and Don'ts; EXPERIENCE.md § Component Patterns (streak-display) + § Accessibility Floor |
| 13 | Loss aversion is the engine — show the number prominently so there is something at stake | DESIGN.md § Typography (dedicated `count` role, 18px/600) + § Components (streak-display as the row's trailing cluster) |
| 14 | Honesty of the metric (identity evidence); Undo protects data honesty | EXPERIENCE.md § Streak State Presentation (Undo transition), § Component Patterns (archived-disclosure "honestly reflecting days elapsed"), § State Patterns ("Never render a streak value the server didn't return"); DESIGN.md § Brand & Style ("honesty without anxiety") |
| 15 | Never manufacture anxiety: no guilt modals, no red alarms, no notifications in MVP; At Risk reads as reassurance | DESIGN.md § Colors ("There is no red" — enforced at token level, strengthening the stance); EXPERIENCE.md § Interaction Primitives (Banned list) + § Inspiration & Anti-patterns |
| 16 | Fixed, predictable rules as the ethical stance — deliberately no variable reward; clarity beats leniency | EXPERIENCE.md § Inspiration & Anti-patterns ("Lifted from Wordle"; "Rejected — celebration chrome") |
| 17 | Streaks private by design — removing the Snapchat anxiety pathology | EXPERIENCE.md § Inspiration & Anti-patterns ("Rejected — Snapchat streak anxiety") |
| 18 | GitHub deleted streaks for inducing junk commits; here the metric IS the behavior | EXPERIENCE.md § Inspiration & Anti-patterns ("Rejected — GitHub's public streak") |
| 19 | Duolingo freeze-inflation lesson — no grace/repair chrome in the UI | EXPERIENCE.md § Inspiration & Anti-patterns ("Rejected — Duolingo's freeze economy", SM-C2) |
| 20 | Check-in tap is part of the reward loop — one tap, immediate; streak increments in the same interaction (FR-7, FR-18) | EXPERIENCE.md § Interaction Primitives ("the tap is part of the reward loop") + § Streak State Presentation (transitions) + § Key Flows (Flow 1 climax) |
| 21 | Architecture constraint on UI: client never derives streaks; renders server-returned `{state, length}` only | EXPERIENCE.md § Foundation + § Interaction Primitives (Banned: client-side streak math, optimistic streak rendering) |
| 22 | Timezone auto-detected via `Intl`, sent on every request; no settings screen (FR-12) | EXPERIENCE.md § Foundation ("no settings surface of any kind") |
| 23 | Midnight materializes on read — refetch on `visibilitychange`/focus, no timers (FR-19, FR-20; edge case 14) | EXPERIENCE.md § Streak State Presentation (transitions) + § State Patterns (Regained visibility / focus) |
| 24 | No milestones/badges/confetti in MVP (amplifiers, deferred per PRD §6.2) | DESIGN.md § Brand & Style ("no badge, no confetti"); EXPERIENCE.md § Inspiration & Anti-patterns ("Rejected — celebration chrome") |

## Adapted (3)

All three fall under the addendum's own delegation: "final wording owned by UX — PRD Open Question 2". The EXPERIENCE.md Microcopy registry explicitly resolves OQ2.

| # | Source directive | Spine location | Deliberate change |
|---|---|---|---|
| A1 | Proposed Broken copy: "Streak ended — a missed day resets to 0" | EXPERIENCE.md § Voice and Tone (Microcopy registry, `state.broken`) | Final: "Missed a day — tap to start a new streak". Reworded to satisfy the addendum's *other* Broken directive (lead with the restart action) — the proposed string led with the loss. The reset-to-0 consequence stays discoverable via the cause clause + the adjacent quiet grey `0` in streak-display. |
| A2 | Proposed microcopy set: "Done today" / "Check in to keep your 12-day streak" / grey dash for Not Started | EXPERIENCE.md § Voice and Tone (Microcopy registry: `state.active`, `state.at-risk`, `state.not-started`) | "Done today" carried verbatim; At Risk parameterized to `{n}-day` with singular handling; Not Started gains an explicit text label "Not started yet" alongside the dash (required once FR-23's shape+label rule applies to every state — the addendum proposed only the dash). |
| A3 | Empty-state sentence: "add a habit, do it daily, watch the streak grow" | EXPERIENCE.md § Voice and Tone (Microcopy registry, `empty.list`) | Final: "Add a habit, do it daily, and watch your streak grow." — minor polish (conjunction + second person "your"), sentence count and teaching content unchanged (FR-6). |

## Dropped (0)

None. Deferred items in the addendum's "Deliberate Cuts & Extension Points" (best-streak subtext, 7-day dot strip, heatmap, milestone bolding) are intentionally absent from the spines as non-MVP; they are cuts by stakeholder decision, not drops by the UX spines.

## Conflict (0)

None. Closest call reviewed: the Broken microcopy reword (A1) — not a conflict, because the addendum assigns final wording to UX (OQ2) and the reword resolves an internal tension between two of the addendum's own Broken directives (carry the break rule vs. lead with restart).
