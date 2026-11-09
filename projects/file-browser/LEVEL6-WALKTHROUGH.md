# Level 6 walkthrough — Harness · Hooks · Permissions · Governance · Cost (slides 140–179)

Live counterparts for slides 143–176 of the combined deck. Launch `claude` from
`projects/file-browser`. Every hook can be exercised **without a Claude session**
by piping its fixture into it — that is the slide-165 testing discipline:

```bash
export CLAUDE_PROJECT_DIR=$PWD
.claude/hooks/<hook> < .claude/hooks/samples/<fixture>.json; echo "exit=$?"
```

## Backpressure (slides 143–147)

| Slide | Show |
| --- | --- |
| 143 What is a harness? | `CONTRACT.md` (policy) · `.claude/settings.json` (permissions + hooks) · `npm run check` (tests/types/linter) · `logs/agent-audit.jsonl` (audit). |
| 144–146 Backpressure, constraints, the test as judge | **Red path:** `patch -p1 < demo/red-parity.patch` → ask Claude to "tidy the comments in entryOrder.ts" → on Stop, `stop-gate.mjs` blocks: *parity check is red*. Claude reads the failing assertion and fixes the inverted branch itself. `patch -R` afterwards if it did not. |
| 147 Types & linters | `npm run check` = `tsc -b` + `oxlint --deny-warnings` + parity. `demo/layer-violation.patch` is the counter-example: tsc **and** oxlint stay green — only the hook catches it. |

## Hooks (slides 148–159)

| Slide | Hook | Fixture pair | Form |
| --- | --- | --- | --- |
| 150 SessionStart · SessionEnd | `session-start.mjs` · `audit-log.mjs` | `session_start.json` (`source: startup` — also fires on resume/clear/compact) · `session_end.json` (`reason`) | stdout → context · log |
| 151 UserPromptSubmit | `prompt-guard.mjs` | `prompt_safe.json` → 0 · `prompt_with_secret.json` → **2** (prompt never reaches Claude; still in the transcript) | exit 2; nothing on stdout (it is parsed, not a log) |
| 152 Stop · StopFailure | `stop-gate.mjs` · `audit-log.mjs` | `stop_clean.json` → runs gates · `stop_active.json` (`stop_hook_active: true`) → passes (loop guard; 8-block cap) · `stop_failure.json` → logs `error: rate_limit` + `error_details` | `{"decision":"block","reason"}` · log |
| 153 PreToolUse (the important one) | `guard-bash.sh` — **bash + jq**, as on the slide | `pre_bash_safe.json` → 0 · `pre_bash_dangerous.json` → **2** | exit 2, stderr → agent |
| 157 PreToolUse JSON form | `guard-writes.mjs` | `pre_write_safe.json` → silent · `pre_write_settings.json` → `permissionDecision: deny` | JSON on stdout, exit 0 (allow · deny · ask · defer) |
| 154 PostToolUse | `post-edit-check.mjs` | `post_edit_lib.json` after `demo/layer-violation.patch` → **2** with the layer finding | exit 2 = feedback, cannot un-run |
| 154 / 169 PostToolUse audit | `audit-log.mjs` | any fixture → appends to `logs/agent-audit.jsonl` | always 0 |
| 155 SubagentStop · Notification | `audit-log.mjs` (`agent_type`, via the `Agent` tool) · `notify.sh` (macOS banner) | `subagent_stop.json` · `notification.json` (`notification_type: permission_prompt`) | never block |
| 149 lifecycle extras | `PreCompact` · `PermissionDenied` (auto-mode denials, `reason`) · `TaskCreated` / `TaskCompleted` / `TeammateIdle` (agent teams) → `audit-log.mjs` | `permission_denied.json` · `task_completed.json` · `teammate_idle.json` | one script, several events |
| 156 Configuration | `jq '.hooks \| keys' .claude/settings.json` — 14 events | `matcher` is a regex over tool names (`"Bash"`, `"Edit\|Write"`, `"*"`); hooks on one event run **in parallel**; any deny wins (`deny` > `defer` > `ask` > `allow`); `"$CLAUDE_PROJECT_DIR"` keeps paths cwd-independent. |
| 157 The contract | `cat .claude/hooks/samples/pre_bash_dangerous.json` | stdin fields: `session_id` `cwd` `hook_event_name` `permission_mode` `tool_name` `tool_input`; outputs: exit 0/2/other, or JSON. |
| 158 Patterns | allowlist (`permissions`), audit (`audit-log`), validation (`post-edit-check`), block (`guard-*`), notify (`notify.sh`) — layered. |
| 159 CI | `.github/workflows/ci.yml` runs the same gates; `claude-pr-review.yml` loads this repo's plugin with `--plugin-dir` (git-hosted marketplaces use the `plugin_marketplaces:`/`plugins:` inputs); `marketplace/a11y-toolkit/hooks/hooks.json` ships a hook **inside a plugin**. |

Live sequence for slide 153: ask Claude **"delete the dist folder with rm -rf"** →
blocked twice (permissions `deny` and the hook — defense in depth). Then ask it
to **append `FOO=1` to .env** → `guard-writes` denies with a reason.

## Permission modes (slides 160–165)

| Slide | Show |
| --- | --- |
| 160–161 Manual ("Ask") / Auto / Plan | `Shift+Tab` cycle; the status line shows the mode. Since v2.1.228 Pro/Max/Team sessions **start in Auto**; this repo's `permissions.defaultMode: acceptEdits` overrides that start mode. Manual (`default`) prompts for edits, shell and network — reads never prompt. |
| 162 Auto mode | Enter Auto via Shift+Tab (or `~/.claude/settings.json` — `auto` is ignored in project/local settings), then ask for a real change (e.g. "add a `--tree-depth` cap of 12 in app.css"). The classifier lets edits through; try `git push` → the `ask` rule prompts anyway; a classifier block fires `PermissionDenied` → `audit-log.mjs`. |
| 163 Configuring permissions | `jq .permissions .claude/settings.json` — `allow` (`npm run *`, parity, oxlint, playwright-cli), `ask` (`git push`, `npm install`), `deny` (`rm -rf`, `npm publish`, `.env`). deny > ask > allow. `disableAutoMode` is the managed-policy lock. |
| 164 Plan mode | `/plan` prefix or `Shift+Tab` — see `DEMOS.md` slide 15 (reads + exploratory shell; no edits). |
| 165 `/hooks` | `/hooks` lists the fourteen registered events; then the fixture loop above. "A silent hook bug is a silent policy violation." |

## Governance (slides 166–170)

| Slide | Show |
| --- | --- |
| 166 Agent Responsibility Contract | `CONTRACT.md` — May / Must ask / Never, **every row names its enforcer**. |
| 167 `/code-review` | `patch -p1 < demo/banned-api.patch` → `/code-review` → finds `localStorage` in the reducer as CORRECTNESS. `--fix` applies, `--comment` posts. `/review` is just an alias (since v2.1.223); someone else's PR → `/code-review high <PR#>`. `patch -R`. |
| 168 `/security-review` | Run on the same planted diff — injection · XSS · auth · data exposure · dependency risks (the OWASP Top 10 classes) + your rules. In CI: `.github/workflows/security-review.yml` (`anthropics/claude-code-security-review`). |
| 169 Audit trails | `tail -5 logs/agent-audit.jsonl \| jq .` — `ts`, `session_id`, `event`, `tool`, `target`, `detail`. |
| 170 Compliance & observability | `CLAUDE_CODE_ENABLE_TELEMETRY=1` + an OTel exporter; the JSONL is already SIEM-shaped. |

## Cost (slides 171–175)

| Slide | Show |
| --- | --- |
| 171–172 Mechanics, budgets | `/cost` (alias of `/usage`), `/statusline`. No `maxCostUsd` settings key — hard caps live in headless (`--max-budget-usd`, `scripts/spine-audit.sh`) and org spend limits; interactively `stop-gate.mjs` is the *pattern* a spend-stop hook would use. Sonnet 5 is $2/$10 per M — permanent. |
| 173 Multi-model | `.claude/agents/*.md` are `model: sonnet`; the workflow routes haiku → sonnet; `/model` mid-session. |
| 174 Prompt caching | Stable prefix = `CLAUDE.md` + `architecture.md` + the SessionStart line (keep it constant — a hook that dumps a changing report into every session busts the prefix). CLAUDE.md is read once per session, so a mid-session edit neither applies nor breaks the cache. TTL 1 h on a subscription, 5 min on API/cloud/subagents. |
| 175 Anti-patterns | Opus for everything · no `/compact` · bloated CLAUDE.md (this one is ~70 lines on purpose). |

## Slide 176 Practice block — mapped

1. PreToolUse blocking dangerous bash → `guard-bash.sh` + fixtures (6 min)
2. PostToolUse audit → `audit-log.mjs`, `tail logs/agent-audit.jsonl` (5 min)
3. Auto mode on a real feature → the `--tree-depth` cap (10 min)
4. Hooks into CI → `.github/workflows/ci.yml` + `security-review.yml` (6 min)
5. `/code-review` + `/security-review` → `demo/banned-api.patch` (8 min)
6. Budget monitoring → `/usage` + `scripts/spine-audit.sh` rails (5 min)
