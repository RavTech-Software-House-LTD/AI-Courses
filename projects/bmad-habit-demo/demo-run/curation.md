# Curated slide excerpts — bmad-habit-demo → Session 2 deck

Every content line below is a VERBATIM line (or verbatim prefix, trailing cut marked `…`)
from the named artifact; standalone `…` lines mark elided regions. Verified by an
adversarial fidelity pass against the source files. Do not paraphrase when placing on slides.

## Slide 20 — Worked output: `brief.md` (Phase 1 · Mary)

Panel title: `_bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/brief.md`

```
## The Problem
A daily habit lives or dies on follow-through, and…
But that only works while the number is trustworthy.…
…
- Day boundaries are computed in the user's IANA timezone…
- Completing a habit twice on the same day counts once…
…
**In (MVP fence):**
…
## Success Criteria
- `npm test` green, including the streak edge-case matrix…
- Manual smoke: create a habit → mark done today → current streak = 1;…
- Streak state is legible at a glance via icon + color + text…
```

## Slide 6 — EARS table Example column (5 rows, from `prd.md`)

Pattern labels are table metadata (the deck's Pattern column), clauses are verbatim
(FR-8, FR-1, FR-17, FR-5, FR-16; trailing cuts marked `…`):

| Pattern | Real PRD clause |
|---|---|
| Ubiquitous | The system shall record at most one Completion per Habit per Local Date. *(FR-8)* |
| Event-driven | When the user submits a new Habit with a name, the system shall create the Habit… *(FR-1)* |
| State-driven | While a Habit has no Completions at all, the system shall report Streak State Not Started… *(FR-17)* |
| Optional | Where a Habit has an Emoji, the system shall display the Emoji before the Habit's name… *(FR-5)* |
| Unwanted-behavior | If a day is missed, then the system shall never repair, adjust, or partially credit… *(FR-16)* |

Note: FR-8's full sentence ends "…per Local Date." and continues; FR-16's If-clause is the
second sentence of its FR body (the deck cell may show it as the pattern's example clause —
it is a verbatim clause, source prd.md:221).

## Slide 24 — Worked output: `prd.md` (Phase 2 · John)

Panel title: `_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md`

```
- **Functional:** convert "I want to do X daily" into a concrete daily score…
- **Emotional:** trust the number — a streak that never lies about a day boundary…
…
#### FR-12: Day boundaries in the user's IANA Timezone *(EARS: ubiquitous)*
The system shall compute all day boundaries, "today", and "yesterday" in the IANA Timezone…
…
#### FR-15: At Risk state *(EARS: state-driven)*
While a Habit has a Completion for yesterday's Local Date but none for today's, the system shall report Streak State At Risk…
…
#### FR-16: Broken state and missed-day reset *(EARS: state-driven + unwanted-behavior)*
While a Habit has at least one Completion but none for today's or yesterday's Local Date, the system shall report Streak State Broken with length 0. If a day is missed, then the system shall never repair, adjust, or partially credit the streak…
…
- **NFR-5 Determinism / testability:** streak domain logic is a pure function with an injectable clock…
```

(For the 1280×720 panel, FR-15/FR-16 body lines will need trailing-trim to ~70 chars — keep
the trim verbatim-prefix + `…`.)

## Slide 30 left — Worked output: `ARCHITECTURE-SPINE.md` (Phase 3 · Winston)

Panel title: `_bmad-output/planning-artifacts/architecture/architecture-bmad-habit-demo-2026-07-05/ARCHITECTURE-SPINE.md`

```
### AD-1 — Fixed stack and monorepo fence `[ADOPTED]`
- **Rule:** React + Vite (Vitest) in `web/`; Node.js + Express JSON API in `api/`; SQLite via better-sqlite3, …
…
### AD-3 — Deterministic streak signature `[ADOPTED]`
- **Rule:** Exactly one canonical streak implementation: `computeStreak(completionDates: string[], timezone: string, now: Date): { state: StreakState, length: number }` …
…
### AD-5 — Completions are immutable date facts `[ADOPTED]`
- **Rule:** A Completion is the pair `(habit_id, local_date)` with `local_date` an ISO `YYYY-MM-DD` string …
…
### AD-13 — TypeScript strict; types cross the boundary, runtime never does
```

## Slide 30 right — Worked output: `epics.md` (Phase 3 · John)

Panel title: `_bmad-output/planning-artifacts/epics.md`

```
### Epic 1: Trustworthy Daily Habit Tracking (MVP)
…
### Story 1.1: Streak Core Vertical Slice with Project Scaffold
…
### Story 1.2: Manage Habits on the Daily List
…
### Story 1.3: One-Tap Check-in and Undo
…
### Story 1.4: Streak States You Can Read at a Glance
```

## Slide 29 (existing readiness slide) — optional real excerpt

Panel title: `_bmad-output/planning-artifacts/implementation-readiness-report-2026-07-05.md`

```
## ✅ READY — with 3 advisory (non-blocking) items
…
**🔴 Critical violations: none.**
**🟠 Major issues: none.**
**🟡 Minor concerns (all non-blocking):**
…
1. **Story 1.1 is oversized** (11 ACs, ~60% of test effort).…
2. **NFR-1 recompute-latency threshold is unquantified.**…
```

## Slides 3 / 15 — framing prose (not an artifact excerpt)

"One real feature — **habit streaks** ('mark it done today, watch the streak grow') —
carried through every BMAD phase, so you can run it Monday morning."
Project: **bmad-habit-demo** — a personal habit tracker (React + Express + SQLite).

## Still pending (after Phase 4 completes)

- Slide 33: `sprint-status.yaml` real YAML (epic-1 block).
- Slide 35: story file `1-1-streak-core-vertical-slice-with-project-scaffold.md` —
  ACs (timezone + missed-day) + task checkboxes + Dev Agent Record status.
- NEW gate slide: `_bmad-output/test-artifacts/traceability/` verdict block.
- Retro: one lesson line if it earns a mention in the Compounding section.
