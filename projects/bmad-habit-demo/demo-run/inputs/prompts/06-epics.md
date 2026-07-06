Use the bmad-create-epics-and-stories skill. Run fully autonomously: this is a non-interactive runner — whenever the workflow presents a menu, elicitation option, or confirmation, choose the recommended/default option and continue; never wait for user input.

Inputs:

- PRD: _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md (+ addendum.md)
- Architecture: the ARCHITECTURE-SPINE.md under _bmad-output/planning-artifacts/architecture/ (discover the run folder)
- UX spec: _bmad-output/planning-artifacts/ux-designs/ux-bmad-habit-demo-2026-07-05/EXPERIENCE.md + DESIGN.md

Story-shaping mandate (stakeholder decision, from demo-run/inputs/concept.md):

- Story 1.1 must be a vertical slice of the streaks feature end-to-end INCLUDING the minimal project scaffold (npm workspaces, Vite React app, Express API, SQLite schema, Vitest setup): mark a habit done today via the API and see the correct current streak, with the streak domain logic fully unit-tested (timezone day-boundary, missed-day reset, same-day idempotency cases).
- Subsequent stories build habit CRUD, the check-in UI with undo, and streak display states.
- Keep the epic/story count honest for an MVP this size — do not pad.
