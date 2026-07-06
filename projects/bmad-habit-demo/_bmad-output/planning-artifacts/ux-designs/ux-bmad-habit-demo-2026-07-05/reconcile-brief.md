---
source: _bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/brief.md
checked-against: DESIGN.md, EXPERIENCE.md (PRD prd-bmad-habit-demo-2026-07-05 supersedes the brief; spines inherit from the PRD)
date: 2026-07-05
scope: superseded-source crack check, not a full audit
---

# Reconcile: Brief → UX Spines

**Verdict:** No UX-relevant idea from the brief fell through the cracks — 15 traced items: 14 Carried, 1 Adapted, 0 Dropped, 0 Conflict.

| # | Brief idea | Class | Where in spines |
|---|---|---|---|
| 1 | "The Solution" one-list framing — the entire MVP UI is one list | Carried | EXPERIENCE §Information Architecture ("One screen — the Daily List"); DESIGN §Layout & Spacing ("the list is the app") |
| 2 | Row anatomy: emoji + name + current streak + streak state | Carried | EXPERIENCE §Information Architecture (habit-row); DESIGN §Components (habit-row) |
| 3 | Tap to check in, streak updates in the same interaction; tap again to undo — today only, instant, no confirmation | Carried | EXPERIENCE §Component Patterns (habit-row), §Interaction Primitives |
| 4 | One-second answer — "Is my streak alive?" within one second of opening | Carried | DESIGN §Brand & Style, §Typography (NFR-1); EXPERIENCE §State Patterns (Cold load) |
| 5 | Four-state legibility wording — icon + color + text, never color alone | Carried | EXPERIENCE §Streak State Presentation, §Accessibility Floor; DESIGN §Components (streak-display, grayscale silhouettes) |
| 6 | Not Started = grey dash, no zero-shaming | Carried | EXPERIENCE §Voice and Tone (state.not-started: "a dash, never a zero"), §Key Flows (Flow 2) |
| 7 | At-risk as most-seen state and "the one moment the UI can change today's behavior" | Carried | EXPERIENCE §Streak State Presentation ("At Risk is designed first… most-seen state (evening use)") |
| 8 | At-risk copy encouraging, never alarming — "Check in to keep your 12-day streak" | Carried (verbatim) | EXPERIENCE §Voice and Tone (state.at-risk); DESIGN §Colors (amber = encouragement, never alarm) |
| 9 | Broken state "leads with the restart action, quietly; no guilt modals" | Adapted | EXPERIENCE state.broken ("Missed a day — tap to start a new streak") opens with the *why* to satisfy FR-16 rule-discoverability, then the restart verb; quietness enforced structurally in DESIGN §Colors (no red token, grey 0). Substance intact |
| 10 | Evening usage posture (once a day, usually evening; today's check-in is the decision at hand) | Carried | DESIGN §Brand & Style; EXPERIENCE §Streak State Presentation, §Key Flows (Flow 1, 9pm) |
| 11 | No-nagging stance — the app never initiates contact | Carried | EXPERIENCE §Interaction Primitives (Banned: notifications of any kind, timers, countdowns) |
| 12 | Streaks private by design; the metric *is* the behavior, nothing to game | Carried | EXPERIENCE §Inspiration & Anti-patterns (Snapchat- and GitHub-streak rejections) |
| 13 | Archive reversible, preserves history, no warning modal; unarchive affordance | Carried | EXPERIENCE §Component Patterns (row-menu, archived-disclosure) |
| 14 | Legibility as "accessibility requirement, not polish" | Carried | EXPERIENCE §Accessibility Floor (WCAG 2.2 AA floor); DESIGN §Colors (contrast figures) |
| 15 | "Watch streaks grow" as the mechanic taught up front | Carried | EXPERIENCE §Voice and Tone (empty.list: "Add a habit, do it daily, and watch your streak grow.") |

Not traced as UX-relevant: the Vision section's e-ink/any-client JSON endpoint note (architecture concern, not a UI idea) and the no-settings-screen timezone stance (carried via PRD §4.3 Notes into EXPERIENCE §Foundation, "no settings surface of any kind" — already inside the PRD chain).
