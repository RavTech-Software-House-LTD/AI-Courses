# Reconcile — Concept Pack vs UX Spines

- Source: `demo-run/inputs/concept.md` (root stakeholder intent; PRD chain supersedes in detail)
- Spines: `DESIGN.md`, `EXPERIENCE.md` (this folder)
- Date: 2026-07-05

**Verdict:** Both spines stay inside the concept pack's MVP scope fence, honor the fixed UI-touching technical constraints, and carry all three flagship streak behaviors as UI-visible truths — 0 conflicts, 0 dropped, 0 scope excursions.

## Carried (12)

| # | Concept truth | Where in spines |
|---|---|---|
| 1 | Habit CRUD: create (name + optional emoji), rename, archive | EXPERIENCE add-composer, row-menu (Rename/Archive); DESIGN component specs |
| 2 | Daily check-in: today's list, tap to mark done today | EXPERIENCE habit-row = one toggle button; Daily List is the whole IA |
| 3 | Undo | Re-tap toggle removes today's Completion; never damages the run ending yesterday (FR-9) |
| 4 | Current streak = consecutive run ending today or yesterday | Streak State Presentation table: Active = run ending today, At Risk = run ending yesterday |
| 5 | Flagship: check-in extends streak immediately | "Rendered in the same interaction from the write response" — At Risk n → Active n+1; no refresh |
| 6 | Flagship: missed day breaks streak (0) | Broken state: grey `0`, "Missed a day — tap to start a new streak" |
| 7 | Flagship: at-risk counts the run ending yesterday | At Risk: hollow amber flame + same count as yesterday's Active; state.at-risk names the count at stake |
| 8 | IANA timezone as explicit param of streak computation | Auto-detected via `Intl`, sent on every request; header shows the Local Date the app believes in; near-midnight edge in Flow 1 |
| 9 | Same-day idempotency | Double-tap absorbed server-side (FR-8); in-flight row ignores taps as presentation hygiene only |
| 10 | React + Vite SPA | EXPERIENCE Foundation: React + Vite, plain React + CSS, single-surface SPA |
| 11 | Client renders states (no client streak math) | Client renders server-returned `{state, length}`, never re-derives; client streak math and optimistic streak rendering explicitly banned |
| 12 | Fence exclusions: no reminders/stats/charts/sharing/multi-user/auth/mobile app | No notification surface ("app never initiates contact"), no stats/charts, no accounts, single user, "not a native app; no PWA" |

## Adapted (4)

| # | Item | Adaptation |
|---|---|---|
| 1 | Unarchive affordance | Concept names only "archive"; PRD FR-4 (superseding chain) adds the reversal — archived-disclosure with Unarchive, streak recomputed honestly server-side |
| 2 | Not Started fourth state (grey dash) | Concept defines active/at-risk/broken; FR-17 adds a dash-not-zero presentation for zero-history habits — inside the streak-display scope |
| 3 | Midnight rollover mechanism | Concept fixes the day-boundary rule, not the UI mechanism; spine chooses read-time materialization via refetch on focus/visibility (FR-19/20), no timers — consistent with client-renders-states |
| 4 | System font stack, no webfonts | Derived from concept's local-first constraint via NFR-3 ("only network is the local API") — a design consequence, not a concept-stated rule |

## Dropped (0)

None.

## Conflicts (0)

None. Nothing in either spine exceeds the fence or contradicts the concept.
