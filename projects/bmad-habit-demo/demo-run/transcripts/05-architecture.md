# 05-architecture

## Command
```
claude -p @demo-run/inputs/prompts/05-architecture.md --permission-mode acceptEdits --allowedTools Bash(uv:*)
```

## Driving prompt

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

## Output

```json
{
  "status": "partial",
  "intent": "create",
  "altitude": "feature",
  "purpose": "build-substrate",
  "doc_workspace": "_bmad-output/planning-artifacts/architecture/architecture-bmad-habit-demo-2026-07-05",
  "spine": "_bmad-output/planning-artifacts/architecture/architecture-bmad-habit-demo-2026-07-05/ARCHITECTURE-SPINE.md",
  "memlog": "_bmad-output/planning-artifacts/architecture/architecture-bmad-habit-demo-2026-07-05/.memlog.md",
  "companions": [],
  "assumptions": [
    "TypeScript (strict, both workspaces) chosen as the language — the concept pack fixes the runtime stack but not the language; the PRD addendum's 'streak.ts' hints TS (AD-13).",
    "Name limit 100 UTF-16 code units and emoji limit 16 UTF-16 code units are architecture-owned picks; the PRD delegated only 'a practical maximum' (AD-15).",
    "API port 3001 and DB path <api>/data/habits.db are conventional picks, both env-overridable (PORT, HABITS_DB_PATH) (AD-14).",
    "No migration framework: idempotent DDL at db open; justified by the addendum's bet that every deferred feature absorbs into the completions-by-date model without migration (AD-12, Deferred).",
    "supertest and @testing-library/react adopted without pinned versions — npm registry and WebSearch were blocked by this run's sandbox; both are marked 'pin at scaffold' in the Stack table. All other stack pins (Node 24 LTS, TypeScript 6.0, React 19.2, Vite 8.0, Vitest 4.1, Express 5.2, better-sqlite3 12.6) were verified current 2026-07-05 and independently reproduced by the verification-audit reviewer.",
    "Browser-vs-Node ICU timezone-database skew is recorded as an accepted risk in AD-7 (same-machine deployment); the reviewer suggestion to validate by Intl constructibility was deliberately rejected because FR-22 mandates rejecting deprecated aliases, which constructibility would accept."
  ],
  "open_questions": [
    "UX-side gap (non-blocking, owner: bmad-ux): the EXPERIENCE.md microcopy registry has no key for the architecture-defined EMOJI_TOO_LONG error code (AD-9/AD-15 introduce it). Suggest adding composer.error.emoji-length with the same inline amber presentation as composer.error.name-length; until then clients reuse that presentation. The spine itself has no unresolved decisions — PRD Open Question 1 (undo API date bounds) is decided in AD-6: DELETE validates the same today-or-yesterday window as check-in, and in-window deletes of absent Completions are idempotent no-op successes."
  ],
  "conflicts_with_prior_decisions": []
}
```
