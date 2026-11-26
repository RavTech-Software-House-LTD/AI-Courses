# Level 8 walkthrough — Agent Teams · Adoption (slides 92–101)

Live counterparts for slides 93–99 of the combined deck. Launch from
`projects/file-browser` with `CLAUDE_CODE_ENABLE_TODO_TOOLS=1 claude` — on Opus 5.5 /
Sonnet 5.5 the shared task list (and the `TaskCreated` / `TaskCompleted` hooks) exist
only with that switch. Agent teams need `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`
— already set in `.claude/settings.json` → `env`. The animation of both runs below is
`course/syllabus/RavTech-L8-Teams-Concept.html` (key `D` on slides 93–96). Level 7 (`/goal`, `/loop`,
headless, Actions, workflows) is in `LEVEL7-WALKTHROUGH.md`.

## Agent Teams (slides 93–96)

| Slide | Show |
| --- | --- |
| 93 What a team is | `jq .env .claude/settings.json` — the only switch. Side effects: while it is on, any subagent Claude *names* launches as a teammate; teams need an interactive session (never under `-p`). |
| 93 Architecture | Lead (you, Opus) + `core-dev` (`src/lib/**`) + `ui-dev` (`src/components/**`, `src/styles/**`) + `qa-tester` (`checks/**`) + `layer-reviewer` (read-only). Substrate: task list `~/.claude/tasks/{team}/` + mailbox `~/.claude/teams/{team}/inboxes/` + `SendMessage`. |
| 94 Subagents vs teammates | `layer-reviewer.md` runs unchanged as either. In-process teammate (default): body *appended*, `skills:`/`mcpServers:` ignored; split-pane: body *is* the prompt, `mcpServers:` honored (see `ui-dev.md`). Named subagents can `SendMessage` each other too (v2.1.206+). |
| 94 Fresh context, coordination | All teammates share **one working tree** — the ownership contracts in each agent body are the collision guard. Tasks are file-locked; files are not. |
| 95 Patterns | Specialization (the four roles) · pipeline (dev → qa → reviewer) · debate (below). |
| 95 Setup — paste block | see below. Permission prompts from teammates bubble up to the lead — you answer them there. Plan approval is **auto-granted** by the lead session (not a human gate): put the lead in plan mode first if you want teammates to plan before editing. |
| 95 Competing hypotheses — paste block | see below (docs example = 5 teammates; this one spawns 5). |
| 96 Human-in-the-loop | `TeammateIdle` / `TaskCreated` / `TaskCompleted` → `audit-log.mjs` in `settings.json` (fixtures `teammate_idle.json`, `task_completed.json`); a TeammateIdle hook that exits 2 keeps the teammate working — the teammate-level twin of `stop-gate.mjs`'s `{"decision":"block"}`. Agent panel: `x` stops a teammate, Enter messages it; shutdown is slow (finishes the current call). |
| 96 Observer agents | `layer-reviewer` = the read-only watchdog; `audit-log.mjs` + `logs/agent-audit.jsonl` = the passive feed. `CLAUDE_CODE_EXPERIMENTAL_OBSERVER_AGENTS=1` + `observer:` frontmatter — experimental and still undocumented (third-party write-ups only), narrate only. |

### Slide 95 — team setup (paste)

> Spawn an agent team: one teammate using the core-dev agent type, one ui-dev,
> one qa-tester. Task: implement keyboard navigation for the sidebar tree
> (story 1.7 / NFR-4) — roving tabindex, ↑↓ move focus, → expands, ← collapses,
> Enter selects, driving `focusedPath` through a new past-tense action.
> `src/state/appReducer.ts`, `src/App.tsx` and `src/lib/types.ts` are mine —
> message me the exact reducer case and action type instead of editing them.
> qa-tester adds a reducer check to `checks/adapter-parity.ts` for the new
> action. Run `npm run check` before reporting done.

(Optional: enter plan mode with `/plan` first — teammates then plan before
editing; the lead auto-approves their plans, edits still prompt you.)

### Slide 95 — competing hypotheses (paste)

> Spawn five teammates using the layer-reviewer agent type. Bug: after
> selecting an image and then quickly selecting a text file, the detail pane
> briefly shows the image's EXIF under the text file's name. Each of you
> defends one hypothesis — (1) the reducer's path stamp on
> `DEEP_DETAIL_RESOLVED` (AD-13), (2) the `cancelled` flag in the App.tsx
> effect, (3) `findFileByPath` returning a stale node, (4) the preview URL
> path stamp, (5) `DetailPane` not remounting on path change. Read the code,
> then try to refute each other by `SendMessage`. Report the surviving
> hypothesis with file:line evidence. Edit nothing.

Both prompts were run for real on Claude Code 2.1.332 (2026-11-26, scratch copy). What
the runs showed:

- **Build:** the lead read the spec first and stopped on a question (story 1.7 already
  names `FOCUS_SET`; no new action) — the team does not start until you answer. It then
  created 3 tasks (2 and 3 blocked by 1), spawned `core-dev` alone, and spawned `ui-dev`
  + `qa-tester` only after task 1 completed. First claim to last completion ≈ 2 minutes.
  The teammates sent **no** messages to each other: the lead had written the interfaces
  into the tasks. Add "Put the work on the shared task list" to the prompt.
- **Debate (run with three reviewers, hypotheses 1, 2 and 5):** six peer-to-peer
  `SendMessage` calls in nine seconds, all three hypotheses refuted in about a minute, and
  one real gap found (`App.tsx:164` dispatches without a `cancelled` check). No tasks were
  created. This is the run to show live: read-only, fast, and visibly peer-to-peer.
- Run the lead in Auto (or pre-approve) — a teammate's permission prompt lands on you.

## Adoption (slides 97–98)

Pilot = this repo's `.claude/`; Rollout = clone the layer to a second project;
Scale = it becomes an internal plugin (`marketplace/` shows the shape).
"Nothing codified" and "autonomy before guardrails" are the two anti-patterns
this repo is built to refute: everything is committed, and Auto mode sits
behind eight hook scripts and a deny list.

## Practice block — mapped

Level 8 (slide 99; homework = slide 100): 1. Agent team — the slide-95 paste (8 min) · 2. Cost
comparison across the 4 paradigms (2 min): run `/usage` after the `/goal`, the
`/loop`, `/spine-sweep` (`/workflows` shows its tokens) and the team; teams cost
the most (each teammate is a full session), `/goal` the least.
