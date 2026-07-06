# 11-dev-story

## Command
```
claude -p @demo-run/inputs/prompts/11-dev-story.md --permission-mode acceptEdits --allowedTools Bash(uv:*),Bash(npm:*),Bash(npx:*),Bash(node:*),Bash(git:*),Bash(mkdir:*),Bash(ls:*),Bash(cat:*)
```

## Driving prompt

Use the bmad-dev-story skill. Run fully autonomously: this is a non-interactive runner — never wait for user input; on any decision point choose the option that keeps the story moving.

Implement Story 1.1 (the streaks vertical slice including scaffold) from its story file: _bmad-output/implementation-artifacts/1-1-streak-core-vertical-slice-with-project-scaffold.md (tracked in sprint-status.yaml as ready-for-dev).

Execution mandate:

- Follow the story tasks in order; implement the code in this repo (npm workspaces: api/ + web/ per the architecture).
- Run the tests and iterate until the full suite is green (`npm test`). Do not mark the story done with failing or skipped tests.
- Keep the streak domain logic pure and deterministic: injectable clock + explicit IANA timezone parameter, no direct `new Date()` in domain code.
- Update the story file's task checkboxes, Dev Agent Record, and File List as you go, and set the story status when complete.

## Output

Warning: no stdin data received in 3s, proceeding without it. If piping from a slow command, redirect stdin explicitly: < /dev/null to skip, or wait longer.
All files are accounted for. The implementation is complete.

`★ Insight ─────────────────────────────────────`
- The `validateId(raw: unknown)` fix illustrates why running `tsc --noEmit` matters even when tests pass: Vitest/esbuild transpiles TypeScript by stripping types without checking them, so TS1484 / TS2345 errors are invisible to the test runner but would surface in production when using stricter `@types/` packages.
- Static serving from the same Express origin (`app.use(express.static(dir))` registered after API routes) eliminates CORS entirely — the browser and API share `localhost:3001`, so there's nothing to cross-origin-allow.
`─────────────────────────────────────────────────`

---

Story 1.1 is done. Here's what closed the gaps the advisor flagged:

| Item | Resolution |
|---|---|
| TypeScript strict compile (`tsc --noEmit`) | Both workspaces typecheck clean. Found and fixed `validateId(raw: string)` → `validateId(raw: unknown)` (TS2345 from `@types/express@5.x` typing params as `string \| string[]`). Added `@types/react` and `@types/react-dom` (React 19 ships no bundled `.d.ts`). |
| `npm run build && npm start` serves one origin | `createApp` accepts `staticDir?: string`; `index.ts` passes `web/dist`; live-tested: `GET /` → 200 HTML, `GET /api/habits?timezone=UTC` → 200 JSON. Root build now compiles both workspaces (`api` then `web`). |
| `@contract` value import verification | Confirmed TS1484 on `import { HabitRow } from '@contract'` (without `import type`); temp file created, error captured, file deleted. |
| Full validation precedence chain pinned | Added `1.1-API-009b` describe block: window-before-existence test + full id→tz→date→window→existence walk for both POST and DELETE routes. |

Story file status: **review**. Sprint-status.yaml: `1-1-…: review`. Final count: 67 API + 1 web = **68 passing tests**.
