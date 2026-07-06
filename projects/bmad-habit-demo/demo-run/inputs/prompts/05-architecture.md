Use the bmad-architecture skill in HEADLESS mode, intent=create. This is a non-interactive runner — do not ask questions; resolve ambiguity from the inputs below or halt blocked with a reason.

Inputs:

- PRD: _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md (+ addendum.md). PRD hands architecture OQ-1 (undo API date bounds — accept any Local Date or reject non-today dates) — decide it.
- UX spec: _bmad-output/planning-artifacts/ux-designs/ux-bmad-habit-demo-2026-07-05/EXPERIENCE.md + DESIGN.md.
- Concept pack (fixed technical constraints — treat as non-negotiable stakeholder decisions): demo-run/inputs/concept.md

Fixed constraints to honor (from the concept pack):

- Frontend: React + Vite; tests with Vitest.
- Backend: Node.js + Express JSON API.
- Storage: SQLite via better-sqlite3 (single local file).
- Monorepo: npm workspaces, `api/` + `web/`.
- Determinism: streak domain logic takes an injectable clock ("now") and an explicit IANA timezone parameter; no direct `new Date()` in domain logic. This must appear as an explicit architectural decision so stories inherit it.
