# live-demo-l7 — Level 7 live demo (slides 83–90)

`timeline.json` here is the self-contained build input for `../../RavTech-L7-Live-Demo.html`: an IDE replica of
Claude Code with one chapter per Level 7 content slide. The chapter `id` equals the slide's `data-demo`.
Every Claude row, verdict line, dialog and shell output comes from a real run on **Claude Code 2.1.323**
(Opus 5.5, 2026-11-13) in scratch copies of `projects/file-browser`. Every file body is inlined.

| Chapter | Slide | Length | Source |
| --- | --- | --- | --- |
| `l7-out-of-chair` | 83 | 34 s | Opens `scripts/spine-audit.sh`, `.claude/loop.md`, `.claude/workflows/spine-sweep.js` and highlights the lines that carry each rung |
| `l7-headless` | 84 | 77 s | `scripts/spine-audit-structured.sh` with `layer-violation` planted → `structured_output`; `--max-turns 2` envelope (exit 1, `error_max_turns`, no `result`); `--tools` vs `--allowedTools` (PROOF.txt); background session start · `claude agents` · `claude stop` |
| `l7-goal` | 85 | 107 s | Red parity → `/goal …` → the real permission dialog → `✔ Goal achieved (59s · 1 turn · 1.5k tokens)`; the turn-limit run that ends "achieved"; `/clear`; the impossible run → `✘ Goal could not be achieved` |
| `l7-loop` | 86 | 79 s | Auto mode; `/loop 2m` → `Scheduled 054c133d`; green tick; `layer-violation` planted (check stays green); the 3:48 tick reports `src/lib/format.ts:15`; listing, quiet tick, self-paced + Esc as cards from a separate session |
| `l7-goal-vs-loop` | 87 | 55 s | A scheduled `/goal …` arriving as plain text (separate session); then `CronDelete` → the goal → `✔ Goal achieved (24s · 1 turn · 1.8k tokens)` → `PASS 26 checks` |
| `l7-workflow-invoke` | 88 | 89 s | `ultracode audit src/ against the spine` → the keyword notice → approval dialog (phases, no agent count) → `/workflows` growing 9 → 74 agents → `⚠ Large workflow` mid-run → stopped with `x` → saved with `s` |
| `l7-workflow-anatomy` | 89 | 89 s | `node spine-sweep.js` → `SyntaxError: Illegal return statement`; the script's `meta` · Scan · `parallel` · `pipeline`; `/spine-sweep` with `layer-violation` + `kind-violation`: 7 agents · 215.1k tokens · 44 s; 2 confirmed, 0 refuted |
| `l7-workflow-cost` | 90 | 45 s | `/cost` after the sweep ($0.91), the ad-hoc session ($7.17), a headless run's `total_cost_usd`; the budget finding |

Chapters 2, 3, 4, 6 and 7 run over 75 s on purpose: every real row stays, only playback is faster. The build's
"over 75 s" warnings for them are expected, as are the "faster than a person types" warnings on long real commands.

## What is not a straight capture

- **Sessions.** Each capture group ran in its own scratch copy and session. Beats from a different session than the
  chapter's main line are drawn as boxed cards with a caption that says "separate session"; rows from two sessions
  are never spliced into one turn.
- **Expanded tool rows.** 2.1.323 collapses shell calls to `Ran 1 shell command`; chapters 3–5 expand them to
  `Bash(<command>)` + output from the session transcript, so the proof the worker printed is visible.
- **Today's files.** `scripts/spine-audit*.sh` and `spine-sweep.js` were fixed after some captures (MCP deny rail,
  closed stdin, `subtype` in the jq filter, read-only scan agent, null filtering). The viewer shows today's files;
  chapter 7's `wc -l` / `node` output was re-run on today's 142-line script. Run output is as captured.
- **Trims.** Long output is cut with `… +N lines`; blank panel rows and repeated poll frames are dropped; two
  ~450-character shell commands are cut at 90 characters; a "Language server couldn't start" notice is removed.
- **Rewrites.** Scratch paths → `/Users/netanele/repos/AI-Courses/projects/file-browser`. The build's leak check
  rejects any private address, scratch path or "workspace not trusted" line.
- **Player limit.** The player cannot remove a tree row, so the script saved in chapter 6
  (`.claude/workflows/spine-audit-full.js`) stays in the sidebar after its `rm`.
- **Captions only:** the `$0.05 → $0.32` budget overshoot, `--bare`, notifications, "Esc does not stop a fixed
  loop", the Stop-gate conflict with a red plant.

## Rebuilding

```bash
SKILL=~/repos/agentnet-marketplace/live-demo-animation
python3 $SKILL/scripts/build_demo.py --timeline course/syllabus/assets/live-demo-l7/timeline.json \
  --project-root projects/file-browser --out course/syllabus/RavTech-L7-Live-Demo.html
```

Expect `problems: []`. To change the demo itself, edit the generators in the git-excluded
`.scratch-demo/timeline-l7/` (`gen_ch1_3.py`, `gen_ch4_5.py`, `gen_ch6_8.py`; raw captures and manifests in
`.scratch-demo/runs/l7/`), then run `python3 .scratch-demo/timeline-l7/assemble.py`. That folder is scratch;
`timeline.json` is the durable source.
