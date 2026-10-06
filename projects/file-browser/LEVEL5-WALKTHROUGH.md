# Level 5 walkthrough — MCP · Skills · Slash commands · Plugins (slides 100–139)

Live counterparts for slides 103–136 of the combined deck. Launch `claude` from
`projects/file-browser`. Setup and reset protocol: `DEMOS.md` §0.

## MCP (slides 103–116)

| Slide | Show | Say |
| --- | --- | --- |
| 103 Big picture | `cat .mcp.json` | Three servers, one client (Claude Code), JSON-RPC over stdio or HTTP. |
| 104 Tools · resources · prompts | `/mcp` → `design-tokens` → inspect | Tools `list_tokens` `get_token` `find_hardcoded_colors`; resource `tokens://css` (attach with `@design-tokens:tokens://css`); prompt `/mcp__design-tokens__token_audit src/styles/detail.css`. Most servers ship only tools — this one ships all three. |
| 105–106 Transports | `.mcp.json`: `design-tokens` and `fs-raw` are `stdio`; `context7` is `http` | Two official transports: stdio + streamable HTTP. The old HTTP+SSE transport is deprecated; since v2.1.265 `--transport http` auto-falls back to SSE for SSE-only servers. |
| 107 JSON-RPC under the hood | `scripts/mcp_smoke.sh` then `scripts/mcp_smoke.sh --raw` | `initialize → notifications/initialized → tools/list → tools/call → resources/read`, the exact frames the client sends (SDK 1.x handshake). |
| 108 Configuration | `.mcp.json` line `"TOKENS_CSS": "${TOKENS_CSS:-./src/styles/tokens.css}"` | Project scope (committed, one-time approval) vs `~/.claude.json` (local/user). Override live: `TOKENS_CSS=/tmp/other.css claude`. |
| 109 Managing servers | `claude mcp list` · `claude mcp get design-tokens` · `/mcp` | `add --transport http`, `add-json`, `remove`, `reset-project-choices`. `claude mcp list` from here also shows your user-scope servers. |
| 110 OAuth | `/mcp` → context7 (no auth) vs a claude.ai connector that "Needs authentication" | `claude mcp login <name>` / `logout <name>`; tokens live in the keychain, never in `.mcp.json`. |
| 111–114 Popular servers | narration | Playwright is the one this repo *could* use — but Playwright CLI is already a devDependency, so it stays off-protocol (slide 129). |
| 115 Security | `fs-raw` vs `design-tokens` | `fs-raw` exposes read/write/move over the whole tree; `design-tokens` exposes three read-only, purpose-named tools. Tool output is untrusted input — the `find_hardcoded_colors` result is data, not instructions. Cost rail: `--max-budget-usd` (headless only, `scripts/spine-audit.sh`). |
| 116 Writing a custom server | `mcp_servers/design-tokens.ts` | TypeScript SDK **1.x** (`@modelcontextprotocol/sdk/server/mcp.js`; 2.x moved to `@modelcontextprotocol/server`): `McpServer` + `registerTool` / `registerResource` / `registerPrompt`, zod `inputSchema` → JSON `inputSchema`, `StdioServerTransport`. Runs with `node --experimental-strip-types` like `checks/`. |

## Skills (slides 117–123)

| Slide | Show | Say |
| --- | --- | --- |
| 117 What is a Skill? | `tree .claude/skills/architecture-audit` | `SKILL.md` + `references/ad-checklist.md` + `examples/sample-report.md` — three levels. Lone-file skills beside it: `add-detail-handler`, `generate-fixture`, `deep-layer-check`. |
| 118 SKILL.md format | `head -8 .claude/skills/architecture-audit/SKILL.md` | `argument-hint`, `allowed-tools: … Bash(npm run *)`. Invocation name = **directory** name. `allowed-tools` pre-approves for the invoking turn only (clears on your next message); a `settings.json` `ask` rule still outranks it. |
| 119 How Skills load | `/context` before and after `/architecture-audit AD-22` | Descriptions always; body only on invocation, then stays across turns (trimmed to 5k tokens/skill after compaction); picked by description, no similarity ranking. |
| 120 Token economics | `/context` skills row · `/doctor` · `/skill-doctor` | 33 skill dirs ≈ 32 descriptions in context; the 29 `bmad-*` ones are the cost lesson. `/doctor` estimates the listing cost; `/skill-doctor` shows per-skill cost + how often each fired. |
| 121 Effective descriptions | `architecture-audit` description | what · when · keywords · **the negative** ("Not for reviewing a diff — that is the layer-reviewer agent's job"). |
| 122 Authoring | narration + `claude plugin init <name>` | do it manually → validate → "turn what we just did into a SKILL.md" → refine. `skill-creator` (official marketplace) interviews you; `claude plugin init` scaffolds a plugin with a starter skill under `~/.claude/skills/`. |
| 123 Skills vs rules | `.claude/rules/architecture.md` vs `.claude/skills/architecture-audit/` | Same invariants: the rule is always-on (<100 tok, a constraint); the skill is a procedure with sub-files and tool grants, paid only when run. |

## Slash commands (slides 124–125)

| Slide | Show | Say |
| --- | --- | --- |
| 124 Custom commands | `.claude/commands/explain-ad.md` → `/explain-ad 13` | `description`, `argument-hint`, `arguments: [ad]` → `$ad` (named). Commands and skills have converged; `.claude/skills/` is preferred, `.claude/commands/` still works (same frontmatter except `name`/`paths`). |
| 125 Arguments | `.claude/commands/new-component.md` → `/new-component Breadcrumb components` | `$0 $1` **0-based**, `` !`ls …` `` pre-processing, `@src/styles/tokens.css`, `allowed-tools: Bash(ls *)`. The HTML comment explains why pre-processing must stay read-only: `!` expansion runs before any turn and cannot answer an `ask` prompt. |

## Plugins & marketplaces (slides 126–131)

| Slide | Show | Say |
| --- | --- | --- |
| 126 What they are | `tree -a marketplace` | `.claude-plugin/plugin.json` is the only thing in `.claude-plugin/`; `skills/`, `commands/`, `agents/`, `hooks/hooks.json` sit at the plugin root. |
| 127 Manifest | `cat marketplace/a11y-toolkit/.claude-plugin/plugin.json` | `name` is the only required field. |
| 128 Marketplaces | `cat marketplace/.claude-plugin/marketplace.json` · `claude plugin validate ./marketplace` · `.claude/settings.json` → `extraKnownMarketplaces` + `enabledPlugins` | A marketplace is a dir (or git repo) with `marketplace.json`. Gotcha: `claude plugin marketplace add` records an **absolute** path — the committed file was hand-edited to `./marketplace`. |
| 129 Real setup | `claude plugin list` vs `claude mcp list` | Add plugins freely (load on demand); ration MCP (names sit in every turn). This repo: 1 plugin, 3 MCP servers. |
| 130 Internal team plugin | narration on `marketplace/` | Same layout in a private repo + version tags = the org's internal marketplace; `/plugin marketplace add owner/repo` (GitHub shorthand) or a full `https://` URL. |
| 131 Lifecycle | `claude plugin disable a11y-toolkit@file-browser-marketplace` → `/a11y` gone → `enable` → `/reload-plugins` · `claude --plugin-dir ./marketplace/a11y-toolkit` | disable to debug without uninstalling; `uninstall --keep-data` keeps plugin data. Roll back by re-pointing the marketplace entry at an older tag/SHA and `/plugin update`. |
| 132–133 Graphify · code-review-graph | `DEMOS.md` §1 Graphify block | code-review-graph builds its *own* graph (MCP + CLI); ~65× median fewer tokens per review question is its own benchmark. |

## Mods (combined deck, slides 63–70)

A mod is a plugin whose JS/TS runs inside Claude Code (v2.1.287+). Six demo
mods in `mods/`, one per slide group; load one at a time with
`claude --plugin-dir mods/<name>` (use `command claude` if your alias adds
flags). Every folder passes `claude plugin validate`; `claude plugin test` runs
its `tests/`.

| Slide | Mod | Run → see |
| --- | --- | --- |
| 63 What a mod can do | — | `ls mods` — six folders, one per group |
| 64 Anatomy | `fb-guard` | "fix a typo in _bmad-output/planning-artifacts/epics.md" → toast + deny · band `fb-guard · N tool calls · 1 blocked` · `/guard` |
| 65 Draw | `fb-draw` | "list src/lib and read fileKind.ts" → spinner `· 3 tools…`, status `last tool: Read`, band, dim `● fb-draw: $ …` lines · "write hello to /tmp/fb-note.txt" → toast · `/fb-pane` → pane, **Clear** |
| 66 Tool calls | `fb-tool-calls` | "run git push --force --dry-run" → refused · "run npm install" → runs with `--no-audit --no-fund` · "npm run dev" → skipped · edit `src/lib/sources/entryOrder.ts` → toast · "run rm -rf dist" → question, pick **Refuse** · "run npm test" → no permission prompt |
| 67 Prompts & turns | `fb-prompts` | "summarize AD-13 in @spine" → path expanded · "what PR title fits this branch?" → branch known · a prompt with `sk-ant-…` → not sent · answers cite AD-n · Explore subagent on Haiku · `done in Ns` under each answer |
| 68 Commands, tools & models | `fb-tools` | `/fb-ad 13` · "use the ad tool for decision 22" · `/fb-triage the export button does nothing` → `Label: bug` · `/fb-tldr` · `/fb-audit-soon` → a turn starts a minute later · `/fb-id` in a second session, `/fb-ping <id>` here |
| 69 Background & system | `fb-background` | toast `session #N` · status `changed files: N` within 30 s · `/fb-info` · `/fb-latest react` · spoken "Claude is done" after a long turn · dim `transcript: …` line after each answer |
| 70 Build, load & trust | `fb-guard` | `claude plugin validate ./mods/fb-guard` → `hooks:` / `calls:` · `cd mods/fb-guard && claude plugin test` → 2 pass · edit `register.ts`, save → reload line |

Reset: `git checkout src/lib/sources/entryOrder.ts package-lock.json mods/`;
`rm /tmp/fb-note.txt`. `.claude-plugin/types/` and `tsconfig.json`, written
into a mod on load, are gitignored.

## Decision framework (slides 135–136)

| Rung | Live artifact | Why this altitude |
| --- | --- | --- |
| CLAUDE.md rule | `.claude/rules/architecture.md` | constraint paid every turn — must be always-on |
| Slash command | `/explain-ad` | one-line repeatable trigger, no procedure to teach |
| Skill | `architecture-audit` | a procedure needed occasionally — body should cost nothing until then |
| Plugin | `a11y-toolkit` | skill + command + agent + hook forming one capability, versioned & distributable |
| MCP server | `design-tokens` | an external *data surface* needs tools, not instructions |

Slide 136 anti-pattern check: 3 MCP servers (well under the slide's ~4–8 band),
1 plugin, 4 hand-written skills — on purpose. The 29 BMAD skills are the "skill
bloat" counter-example, kept deliberately so the cost is visible.
