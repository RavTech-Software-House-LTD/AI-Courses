# 13-retro

## Command
```
claude -p @demo-run/inputs/prompts/13-retro.md --permission-mode acceptEdits --allowedTools Bash(uv:*)
```

## Driving prompt

Use the bmad-retrospective skill. Run fully autonomously: this is a non-interactive runner — whenever the workflow presents a menu, elicitation option, or confirmation, choose the recommended/default option and continue; never wait for user input.

Run the retrospective for the first implementation increment of bmad-habit-demo: Story 1.1 (streaks vertical slice) is implemented and gated. Inputs to discover under _bmad-output/: sprint-status.yaml, the Story 1.1 file (Dev Agent Record included), and the quality-gate/traceability output. Capture lessons that should feed the next stories (what worked in the story shaping, what the gate flagged, what to codify for future runs).

## Output

Warning: no stdin data received in 3s, proceeding without it. If piping from a slow command, redirect stdin explicitly: < /dev/null to skip, or wait longer.
The `customize.toml` shows `on_complete = ""` — no post-completion hook to execute.

`★ Insight ─────────────────────────────────────`
The YAML `action_items` section in `sprint-status.yaml` creates a lightweight project memory: future sprint-planning or retro passes can filter open items by epic to see what was committed without reading the full retro document. This is the same pattern as a JIRA backlog but file-native — it survives without any external system.
`─────────────────────────────────────────────────`

---

**Retrospective complete.** Here's the summary:

### What was done

**Step 1–5 (Discovery):** Loaded sprint-status.yaml, story 1.1 file, traceability matrix, epics, and architecture. Detected Epic 1 in-progress (1 of 4 stories in review), confirmed partial retro per user's explicit scope.

**Step 3 (Deep story analysis):** Extracted all dev notes, completion notes, and gate findings from Story 1.1. Five meaningful learnings surfaced:
1. UTC/ICU 77.1 quirk (`UTC` absent from `Intl.supportedValuesOf`) — documented workaround
2. TypeScript 6.0 + React 19 require explicit `@types/*` devDependencies
3. Vitest picks up `dist/**` compiled test files — fixed via `api/vitest.config.ts`
4. Express 5 types `req.params` as `string | string[]` — validators must accept `unknown`
5. Gate correctly flagged missing UNIT-018 stress test (15-min fix, CONCERNS not FAIL)

**Step 12 (Save + update):**
- Retrospective saved: `_bmad-output/implementation-artifacts/epic-1-retro-2026-07-05.md`
- `sprint-status.yaml` updated: `epic-1-retrospective: done`, 5 action items appended

### Key action items for the next sprint

| Priority | Action | Est. effort |
|----------|--------|-------------|
| P1 (unblocks gate) | Add `1.1-UNIT-018` stress test (1,000 consecutive dates) to `streak.test.ts` | ~15 min |
| P0 (Epic gate) | Implement `todayLocalDate()` + `1.2-UNIT-001` in `web/src/api/` in Story 1.2 | Story 1.2 task |
| Advisory | Mark Story 1.1 `done` after stress test passes | 1 line |
| Advisory | Add Express 5 `unknown` param pattern to route dev template | Documentation |
