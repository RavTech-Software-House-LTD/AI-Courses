# bmad-habit-demo

A **real, end-to-end greenfield run of the BMAD Method (v6.9.0)** — built for Session 2 of the
RavTech Agentic Engineering course. Every artifact in this repo was produced by an actual BMAD
workflow run inside Claude Code; nothing is mocked.

**The product:** a personal habit tracker (React + Vite, Express, SQLite) whose flagship feature
is **streaks** — "mark a habit done today, watch the streak grow" — with timezone-correct day
boundaries, honest missed-day resets, and same-day idempotency.

**The one story implemented:** Story 1.1 — *Streak Core Vertical Slice with Project Scaffold*
(Amelia's `bmad-dev-story`). Stories 1.2–1.4 remain as ready artifacts, exactly as a real team
would leave a sprint mid-flight.

## How this repo was made

```bash
npx bmad-method@6.9.0 install --yes --directory . --modules bmm,tea --tools claude-code
```

Then 13 workflows, each run as a headless Claude Code session (`claude -p`). The exact driving
prompt for every run is in `demo-run/inputs/prompts/`, and the full transcript (command +
prompt + output) is in `demo-run/transcripts/`.

| # | Phase | Workflow (agent) | Artifact |
|---|-------|------------------|----------|
| 00 | Install | `npx bmad-method install` | `_bmad/`, `.claude/skills/bmad-*` |
| 01 | 1 · Analysis | `bmad-brainstorming` (Mary 📊) | `_bmad-output/brainstorming/brainstorm-streak-mechanics-2026-07-05/brainstorm-intent.md` |
| 02 | 1 · Analysis | `bmad-product-brief` (Mary 📊) | `_bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/brief.md` (+ `addendum.md`) |
| 03 | 2 · Planning | `bmad-prd` (John 📋) | `_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md` — 23 FRs, all EARS-tagged |
| 04 | 2 · Planning | `bmad-ux` (Sally 🎨) | `_bmad-output/planning-artifacts/ux-designs/ux-bmad-habit-demo-2026-07-05/EXPERIENCE.md` + `DESIGN.md` |
| 05 | 3 · Solutioning | `bmad-architecture` (Winston 🏗️) | `_bmad-output/planning-artifacts/architecture/architecture-bmad-habit-demo-2026-07-05/ARCHITECTURE-SPINE.md` — AD-1…AD-17 |
| 06 | 3 · Solutioning | `bmad-create-epics-and-stories` (John 📋) | `_bmad-output/planning-artifacts/epics.md` — 1 epic, 4 stories |
| 07 | 3 · Solutioning | `bmad-testarch-test-design` (Murat 🧪, TEA) | `_bmad-output/test-artifacts/test-design-epic-1.md` |
| 08 | 3 · Solutioning | `bmad-check-implementation-readiness` | `_bmad-output/planning-artifacts/implementation-readiness-report-2026-07-05.md` — **READY** (0 critical · 0 major · 3 minor) |
| 09 | 4 · Implementation | `bmad-sprint-planning` | `_bmad-output/implementation-artifacts/sprint-status.yaml` |
| 10 | 4 · Implementation | `bmad-create-story` | `_bmad-output/implementation-artifacts/1-1-streak-core-vertical-slice-with-project-scaffold.md` |
| 11 | 4 · Implementation | `bmad-dev-story` (Amelia 💻) | `api/` + `web/` — working code + green Vitest suite |
| 12 | 4 · Implementation | `bmad-testarch-trace` (Murat 🧪, TEA) | `_bmad-output/test-artifacts/traceability/` — quality-gate verdict |
| 13 | 4 · Implementation | `bmad-retrospective` | retrospective doc under `_bmad-output/` |

## Run the app

```bash
npm install
npm test          # full suite (68) incl. the streak edge-case matrix (timezone, missed-day, DST)
npm run dev       # API on :3001, web on Vite's dev port (proxying /api → :3001)
# or, single-origin production build:
npm run build && npm start   # serves web/dist + API together on :3001
```

Open the web URL and you get a working habit list: add a habit, tap to check it in,
and watch the streak update live — with the four streak states (active / at-risk /
broken / not-started) rendered per the UX spec (flame = alive today, amber = at-risk,
no alarm color).

> **Note on the UI:** `web/src/App.tsx` is a **hand-built teaching screen** so there's
> something to show in class. It talks to the *real* Story-1.1 API, but it is **not** a
> BMAD-generated artifact — the method-driven habit UI is Stories **1.2–1.4**, still in
> `backlog`. Everything under `_bmad-output/`, `api/`, and the domain/test code *is* from
> the real BMAD run.

## Where to look first

- `demo-run/inputs/concept.md` — the "stakeholder answers" every workflow consumed.
- `_bmad-output/planning-artifacts/prds/…/prd.md` §4.3 — the streak FRs in EARS notation.
- `ARCHITECTURE-SPINE.md` AD-3 — `computeStreak(completionDates, timezone, now)`: one pure,
  deterministic function; every time-related edge case is just two `now` values in a test.
- `api/src/domain/streak.ts` + `streak.test.ts` — that decision, as code.
- `demo-run/curation.md` — which excerpts appear on the course slides, with fidelity rules.

## The compounding trail

Each artifact is the next agent's context: brainstorm → brief → PRD → UX → architecture →
epics → test design → readiness gate → sprint file → story file → code → quality gate → retro.
Open questions travel with owners (the PRD handed OQ-1 to architecture, OQ-2/OQ-3 to UX — and
each was explicitly resolved downstream). That hand-off chain, not any single document, is the
method.
