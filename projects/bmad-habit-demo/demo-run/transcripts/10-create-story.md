# 10-create-story

## Command
```
claude -p @demo-run/inputs/prompts/10-create-story.md --permission-mode acceptEdits --allowedTools Bash(uv:*)
```

## Driving prompt

Use the bmad-create-story skill. Run fully autonomously: this is a non-interactive runner — whenever the workflow presents a menu, elicitation option, or confirmation, choose the recommended/default option and continue; never wait for user input.

Create the story file for Story 1.1 — the streaks vertical slice including the minimal project scaffold — as defined in the epics document and tracked in sprint-status.yaml (discover exact paths under _bmad-output/). Pull acceptance criteria from the PRD's streak requirements (timezone day-boundary, missed-day reset, at-risk state, same-day idempotency) and the architectural constraints (npm workspaces api/+web/, injectable clock, better-sqlite3), plus the Epic-1 test design from _bmad-output/test-artifacts/.

## Output

Warning: no stdin data received in 3s, proceeding without it. If piping from a slow command, redirect stdin explicitly: < /dev/null to skip, or wait longer.
`★ Insight ─────────────────────────────────────`
- The story file explicitly tables the **forbidden patterns** (ambient `new Date()`, `toISOString()`, stored streak, etc.) as a lookup table rather than burying them in prose — this is the primary mechanism for preventing the "R1: wrong-day crediting" score-9 risk from recurring in implementation.
- The **tick-counter fake clock** pattern (`let readCount = 0; const ticking = () => { readCount++; return new Date(); }`) is a precision test technique that proves the single-read-per-request invariant without any timer mocking library — pure closure counting.
`─────────────────────────────────────────────────`

---

**🎯 BMad Method Story 1.1 Created — Netanele!**

**Story Details:**
- Story ID: 1.1
- Story Key: `1-1-streak-core-vertical-slice-with-project-scaffold`
- File: `_bmad-output/implementation-artifacts/1-1-streak-core-vertical-slice-with-project-scaffold.md` (613 lines)
- Status: `ready-for-dev`

**Sprint Status Updated:**
- `epic-1`: `backlog` → `in-progress`
- `1-1-...`: `backlog` → `ready-for-dev`

**What the story covers:**
- All 11 ACs from the epics document (AC 1.1.1–1.1.11), each with exact BDD phrasing
- 14 implementation tasks broken into ~40 subtasks, ordered by dependency (scaffold → types → domain → db → http → tests → web)
- Complete forbidden-patterns table (ambient clock, date libs, stored streak, UTC-derived dates, 201/204 status codes, etc.)
- Clock injection pattern with code examples, including the tick-counter test for the single-read invariant
- Exact validation precedence order (id grammar → timezone → date format → date window → existence)
- All 15 P0 API test cases from the test design document (1.1-API-001 through 1.1-API-015) with supertest/`:memory:` harness pattern
- DST-specific test dates (New York 2026-03-08 spring-forward, 2026-11-01 fall-back) for R2 risk mitigation
- SQL DDL, naming conventions, and the critical `ORDER BY local_date ASC` pin

**Next step:** Run `bmad-dev-story` to implement Story 1.1.
