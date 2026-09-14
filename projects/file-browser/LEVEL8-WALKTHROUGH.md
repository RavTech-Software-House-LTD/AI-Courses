# Level 8 walkthrough — Agent Teams · Adoption (slides 215–235)

Live counterparts for slides 217–231 of the combined deck. Launch `claude` from
`projects/file-browser`. Agent teams need `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`
— already set in `.claude/settings.json` → `env`. Level 7 (`/goal`, `/loop`,
headless, Actions, workflows) is in `LEVEL7-WALKTHROUGH.md`.

## Agent Teams (slides 217–227)

| Slide | Show |
| --- | --- |
| 217 Level 8 | `jq .env .claude/settings.json` — the only switch. Side effects: while it is on, any subagent Claude *names* launches as a teammate; teams need an interactive session (never under `-p`). |
| 218 Architecture | Lead (you, Opus) + `core-dev` (`src/lib/**`) + `ui-dev` (`src/components/**`, `src/styles/**`) + `qa-tester` (`checks/**`) + `layer-reviewer` (read-only). Substrate: task list `~/.claude/tasks/{team}/` + mailbox `~/.claude/teams/{team}/inboxes/` + `SendMessage`. |
| 219 Subagents vs teammates | `layer-reviewer.md` runs unchanged as either. In-process teammate (default): body *appended*, `skills:`/`mcpServers:` ignored; split-pane: body *is* the prompt, `mcpServers:` honored (see `ui-dev.md`). Named subagents can `SendMessage` each other too (v2.1.206+). |
| 220–221 Fresh context, coordination | All teammates share **one working tree** — the ownership contracts in each agent body are the collision guard. Tasks are file-locked; files are not. |
| 222 Patterns | Specialization (the four roles) · pipeline (dev → qa → reviewer) · debate (slide 225). |
| 223 Setup — paste block | see below. Permission prompts from teammates bubble up to the lead — you answer them there. Plan approval is **auto-granted** by the lead session (not a human gate): put the lead in plan mode first if you want teammates to plan before editing. |
| 225 Competing hypotheses — paste block | see below (docs example = 5 teammates; this one spawns 5). |
| 226 Human-in-the-loop | `TeammateIdle` / `TaskCreated` / `TaskCompleted` → `audit-log.mjs` in `settings.json` (fixtures `teammate_idle.json`, `task_completed.json`); a TeammateIdle hook that exits 2 keeps the teammate working — the teammate-level twin of `stop-gate.mjs`'s `{"decision":"block"}`. Agent panel: `x` stops a teammate, Enter messages it; shutdown is slow (finishes the current call). |
| 227 Observer agents | `layer-reviewer` = the read-only watchdog; `audit-log.mjs` + `logs/agent-audit.jsonl` = the passive feed. `CLAUDE_CODE_EXPERIMENTAL_OBSERVER_AGENTS=1` + `observer:` frontmatter — experimental and still undocumented (third-party write-ups only), narrate only. |

### Slide 223 — team setup (paste)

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

### Slide 225 — competing hypotheses (paste)

> Spawn five teammates using the layer-reviewer agent type. Bug: after
> selecting an image and then quickly selecting a text file, the detail pane
> briefly shows the image's EXIF under the text file's name. Each of you
> defends one hypothesis — (1) the reducer's path stamp on
> `DEEP_DETAIL_RESOLVED` (AD-13), (2) the `cancelled` flag in the App.tsx
> effect, (3) `findFileByPath` returning a stale node, (4) the preview URL
> path stamp, (5) `DetailPane` not remounting on path change. Read the code,
> then try to refute each other by `SendMessage`. Report the surviving
> hypothesis with file:line evidence. Edit nothing.

Both team prompts are dry-run-documented, not captured runs.

## Adoption (slides 228–230)

Pilot = this repo's `.claude/`; Rollout = clone the layer to a second project;
Scale = it becomes an internal plugin (`marketplace/` shows the shape).
"Nothing codified" and "autonomy before guardrails" are the two anti-patterns
this repo is built to refute: everything is committed, and Auto mode sits
behind eight hook scripts and a deny list.

## Practice block — mapped

Level 8 (slide 231): 1. Agent team — the slide-223 paste (8 min) · 2. Cost
comparison across the 4 paradigms (2 min): run `/usage` after the `/goal`, the
`/loop`, `/spine-sweep` (`/workflows` shows its tokens) and the team; teams cost
the most (each teammate is a full session), `/goal` the least.
