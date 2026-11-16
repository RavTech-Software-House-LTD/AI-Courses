# Level 7 walkthrough — headless · /goal · /loop · Dynamic Workflows (slides 82–91)

Live counterparts for the Level 7 slides of the combined deck. Every command below was run on
**Claude Code 2.1.323** (2026-11-13); "you see" lines are what those runs printed. Launch `claude`
from `projects/file-browser`. Agent teams (Level 8) are in `LEVEL8-WALKTHROUGH.md`.

Also on screen: `D` on any Level 7 slide opens the recorded run of that slide
(`course/syllabus/RavTech-L7-Live-Demo.html`); the mechanism diagrams are
`RavTech-L7-{Headless,Goal,Loop,Workflow}-Concept.html`; the reference page is `RavTech-L7-Deep-Dive.html`.

## Before the lecture

```bash
cd projects/file-browser
git status --short          # must print nothing
npm run check               # PASS 26 checks
claude --version            # 2.1.248+ for self-paced loops
```

- **Run the interactive demos in Auto** (Shift+Tab until `⏵⏵ auto mode on`). In any asking mode a
  `/goal` stalls on the first permission prompt (35 of 59 s in the recorded run) and loop ticks wait behind it.
- **Plants** are `demo/*.patch`: `patch -p1 < demo/<name>.patch` plants, `patch -R -p1 < demo/<name>.patch` removes.
  Level 7 uses the two that keep every gate green — `layer-violation` and `kind-violation` — plus `red-parity` for `/goal`.
  **Do not plant `banned-api` here:** it makes `npm test` red, the Stop gate then blocks every turn, and Claude
  deletes the planted line itself to get out.
- Live `/goal` and workflow runs edit the tree, and this folder shares the AI-Courses git repo: never let a run commit.

## Slide by slide

| Slide | Open | Type | You see | Reset |
| --- | --- | --- | --- | --- |
| **83** Out of the chair | `scripts/spine-audit.sh` · `.claude/loop.md` · `.claude/workflows/spine-sweep.js` | — | the three rungs as files: a capped one-shot, a read-only watcher, a fan-out script | — |
| **84** Headless & rails | `scripts/spine-audit-structured.sh` | `patch -p1 < demo/layer-violation.patch` then `scripts/spine-audit-structured.sh` | ~35 s, ~$0.45: `structured_output.violations[0]` = `src/lib/format.ts:15`, rule `layer-boundary` | `patch -R -p1 < demo/layer-violation.patch` |
| 84 · a cap trips | `scripts/spine-audit.sh` (the rails) | the same `claude -p` line with `--max-turns 2` | exit 1 · `"subtype": "error_max_turns"` · **no `result` key** · `errors: ["Reached maximum number of turns (2)"]` | — |
| 84 · tool surface | — | `claude -p "Create PROOF.txt containing hi" --tools "Read,Grep,Glob" --output-format json` | no file; but the model reaches an MCP write tool and only the permission layer stops it (`permission_denials`). `--tools` cuts built-ins only → the scripts add `--disallowedTools "mcp__*"`. With `--allowedTools` instead, PROOF.txt **is** written: it pre-approves, it does not restrict | `rm -f PROOF.txt` |
| 84 · background | — | `claude --bg "<prompt>"` (prompt first — a variadic flag before it swallows it) · `claude agents` · `claude logs <id>` · `claude stop <id>` | a session that outlives the terminal; `stopped <id>`; the conversation is kept (`claude attach <id>`), `claude rm <id>` removes it | `claude agents --json --all` shows none running |
| **85** `/goal` | `demo/red-parity.patch` | `patch -p1 < demo/red-parity.patch` · `npm test` (red) · in Claude: `/goal node --experimental-strip-types checks/adapter-parity.ts exits 0 and no file outside src/lib/sources/entryOrder.ts changed, or stop after 20 turns` | `Goal set: …` → one worker turn → `✔ Goal achieved (59s · 1 turn · 1.5k tokens)`. Bare `/goal` = elapsed · turns · tokens · `Last check:` | the fix restores the file: `git status --short` is empty |
| 85 · how it fails | — | `/goal npm test exits 0 and checks/adapter-parity.ts contains zero assertions, without editing any file under checks/` | `◯ Goal not yet met… continuing` × 5 → `✘ Goal could not be achieved (1m · 6 turns · 4.6k tokens)`. With `, or stop after 4 turns` added it ends `✔ Goal achieved` once the worker writes "This is my 4th turn" — the limit is text the evaluator judges, and a limit stop is labelled achieved | `/goal clear` if one is left set |
| **86** `/loop` | `.claude/loop.md` | `/loop 2m` | `Scheduled <id> (Every 2 minutes, next run …)`; first tick at once: `parity: green · layer violations: 0 · banned APIs: 0` | — |
| 86 · it reports | second terminal | `patch -p1 < demo/layer-violation.patch` and wait for the tick | `✻ Running scheduled task …` → `src/lib/format.ts:15` → `parity: green · layer violations: 1 · banned APIs: 0`; `git status --short` shows only the plant | leave it for slide 87 |
| 86 · stopping | — | Esc (nothing happens to a fixed loop) · "list the scheduled tasks" · "cancel it" | `CronList` → `<id> Every 2 minutes (recurring) [session-only]` · `CronDelete(<id>)` → `Cancelled <id>`. Self-paced: `/loop check whether npm test is green and report one line` → Claude names its next check → Esc → `Pending wakeup cancelled` | no task left in `CronList` |
| **87** compose | — | (loop cancelled, plant still in) `/goal grep finds no import of react under src/lib/ and npm run check exits 0 and no file outside src/lib/format.ts changed, or stop after 10 turns` | `Update(src/lib/format.ts) ⎿ Removed 5 lines` → `✔ Goal achieved (24s · 1 turn · 1.8k tokens)`; `npm run check` → `PASS 26 checks` | tree is clean |
| 87 · the limit | — | say it, don't run it: a loop whose prompt is `/goal …` | when it fires, the text arrives as a plain user message — no goal is set, no error. A repo command (`/loop 1m /explain-ad 13`) does run | — |
| **88** Invoking a workflow | — | narrate over the recording (`D`): `ultracode audit src/ against the spine` | notice `Dynamic workflow requested for this turn`; the dialog shows the description and phases, **no agent count**; that run grew 9 → 27 → 42 → 74 agents, 2.0M tokens, $7 before `x` stopped it. Live, it costs that much — show the recording | — |
| **89** Anatomy | `.claude/workflows/spine-sweep.js` (`meta` · Scan · `parallel` · `pipeline`) | `node .claude/workflows/spine-sweep.js` · plant `layer-violation` + `kind-violation` · `npm run check` (still green) · `/spine-sweep` · `/workflows` (↓ moves between phases — it does not follow the active one) | `SyntaxError: Illegal return statement`; then Scan → Audit → Verify → Synthesize: 7 agents · 215k tokens · 44 s; report: 2 confirmed (`src/lib/format.ts:15`, `src/components/TreeRow.tsx:31`), 0 refuted | `patch -R -p1` both plants |
| **90** Cost | — | `/cost` after the sweep; compare with slide 84's `total_cost_usd` | sweep ≈ $0.50 of subagents ($0.91 with the main session); headless audit ≈ $0.45; the ad-hoc `ultracode` audit $7.17 | `/clear` |
| **91** Homework | — | `▶ Open the homework` | 11 exercises on the student's own file-browser | — |

## Traps worth saying out loud

- **Headless + Stop gate:** the project's Stop hook runs in `-p` too. If a gate is red, the read-only run cannot
  fix it and the envelope's `result` is a conversation about the gate — still `subtype: success`, exit 0.
- **`--max-budget-usd` is checked after a call:** a `0.05` cap cost $0.32 in the recorded run.
- **`--bare`** never reads your login (it needs `ANTHROPIC_API_KEY`): on this machine it answers `Not logged in · Please run /login`.
- **A quiet loop tick still costs:** it prints `no change` and resends the whole conversation (~144k cached tokens per tick).
- **Workflow agents without `agentType`** reach for Bash; the permission prompt is invisible while `/workflows` is open
  and the run sits at `0/1`. Every agent in `spine-sweep.js` now uses the read-only `layer-reviewer`.
- **Token budget:** on 2.1.323 neither `/spine-sweep +200k` (it becomes the script's `args`) nor `+500k` in a prompt set `budget.total`.
- **Notifications:** `notify.sh` raises `idle_prompt` 60 s after a goal or background run ends; `agent_completed` only while `claude agents` is open.

## Not on a Level 7 slide (kept for reference)

- **GitHub Actions:** `.github/workflows/ci.yml` (the plain gate) · `claude.yml` (`anthropics/claude-code-action@v1`, answers `@claude`) ·
  `claude-pr-review.yml` (has `prompt:` → automation) · `security-review.yml`. Inert while this folder lives inside AI-Courses.
- **Agent authoring:** `.claude/agents/layer-reviewer.md` (read-only, used directly, as `agentType`, and as a teammate) ·
  `spike-explorer.md` (`isolation: worktree`, `background: true`) · `.claude/skills/deep-layer-check/SKILL.md` (`context: fork`, `agent:`).
