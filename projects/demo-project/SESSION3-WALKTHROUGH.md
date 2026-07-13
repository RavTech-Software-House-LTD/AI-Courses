# SESSION3-WALKTHROUGH.md — Session-3 live runbook (MCP · Skills · Slash commands · Plugins)

Copy-paste scripts so the instructor never improvises, in **slide order**. Everything
here reproduces live on this small repo — every command below was executed and its
output verified while building this layer. Session-1 demos live in
[`DEMOS.md`](DEMOS.md).

> ## ⟲ Reset between runs (important)
> `billing.db` is **gitignored** — the committed truth is the seeder. Before class
> (and between cohorts):
> ```bash
> uv run python scripts/seed_billing_db.py
> ```
> Expected: `seeded billing.db: 3 users, 3 subscriptions, 8 invoices (2 planted dirty rows …)`

> **Planted states (don't "fix" before demoing):**
> - `invoices` row **7** → `amount_cents = 4499.5` stored as REAL (float money in the DB).
> - `invoices` row **8** → issued to `mallory`, who has no `users` row (orphan invoice).
>
> Both exist so the `billing-audit` skill has something real to find.

### Setup (once)

```bash
uv sync
uv run python scripts/seed_billing_db.py
uvx mcp-server-sqlite --help    # pre-warm the generic sqlite MCP (downloads on first spawn)
```

Then start Claude Code from inside the repo: `claude`.

---

## MCP — the big picture (slide 4)

Nothing to run — point at [`.mcp.json`](.mcp.json): this one file wires **three**
servers into every session on this repo. Claude Code is the *client*; each entry
is a *server*. Before MCP you'd write three bespoke integrations (O(N×M)); with
MCP each side implements the protocol once (O(N+M)). The recap's presenter notes
now pre-empt the sharp student who says "just use `gh`/`curl` from Bash": that
works, but it's ad-hoc and brittle — no schemas, no discovery, no managed auth.

## MCP — tools, resources & prompts (slide 5)

All three capability types are live on this repo's own server — one demo per
"who pulls the trigger":

1. **Tools (the model decides)** — `/mcp` → billing-data → 4 tools. The model
   picks them mid-reasoning (the later demos show this).
2. **Resource (the app decides)** — type `@`, pick
   `@billing-data:schema://tables`, then:
   ```
   Looking at @billing-data:schema://tables — which columns hold money, and in what unit?
   ```
   Expected: the DDL arrives as an attachment (like an @-mentioned file);
   Claude answers `amount_cents` / `unit_price_cents`, integer cents —
   **no tool call happened**.
3. **Prompt (you decide)** — type `/` and run:
   ```
   /mcp__billing-data__tenant_billing_report alice
   ```
   Expected: the template from `tenant_billing_report()` in
   [`mcp_servers/billing_data.py`](mcp_servers/billing_data.py) is injected and
   drives `get_subscription` + `list_invoices`, quoting `*_display` Decimal
   strings.

Narrate the deliberate twist: the schema is exposed **twice** — as the
`describe_schema` tool (model-pulled) and as the `schema://tables` resource
(user-attached). Same data, different trigger — that's the whole slide.

## MCP — transports (slides 6–7)

`.mcp.json` demonstrates both live transports:

| Server | Transport | What that means |
|---|---|---|
| `billing-db` | `stdio` | Claude Code **spawns the process** per session; JSON-RPC over stdin/stdout |
| `billing-data` | `stdio` | same — our own server (below) |
| `context7` | `http` | remote server, request per call (a.k.a. streamable-http) |

Slide 7 (the fine-print slide, new) untangles the two usual confusions: what's
deprecated is the old two-endpoint **HTTP+SSE** transport — SSE itself lives on as
the optional streaming mode *inside* streamable HTTP; WebSocket is a **custom
transport** outside the official spec, and **not** an option of
`claude mcp add --transport` (http · sse · stdio only) — see Slide corrections.

## MCP — JSON-RPC under the hood (slide 8)

The whole protocol, visible in one script — it pipes raw JSON-RPC frames into our
stdio server exactly the way Claude Code does:

```bash
./scripts/mcp_smoke.sh
```

Expected: **three** result frames —

1. `id 1` `initialize` → `"serverInfo":{"name":"billing-data", …}` (the handshake)
2. `id 2` `tools/list` → all 4 tools **with their input schemas** — note the schemas
   were generated from Python type hints, and the descriptions from docstrings
3. `id 3` `tools/call revenue_summary` → `"paid_display": "385.00", "outstanding_display": "438.99"`

Narrate: the `notifications/initialized` line gets no response (it's a JSON-RPC
*notification*, no `id`). This is all MCP is — everything else is transport.

## MCP — configuration & scopes (slide 9)

Open [`.mcp.json`](.mcp.json). Teaching points on the `billing-data` entry:

- `"command": "uv", "args": ["run", "python", "mcp_servers/billing_data.py"]` — the
  server runs inside the project venv, no global install.
- `"BILLING_DB_PATH": "${BILLING_DB_PATH:-./billing.db}"` — **env expansion with a
  default**. Override live: `BILLING_DB_PATH=/tmp/other.db claude` (server now reads
  the other file; unset → the default kicks in).

Scopes (current docs — the deck simplifies, see Slide corrections):

| Scope | Stored in | Shared? |
|---|---|---|
| local (default) | `~/.claude.json`, under this project's path | no |
| **project** | `.mcp.json` in repo root ← *this repo* | yes, via git |
| user | `~/.claude.json` | no (all your projects) |

Project-scoped servers need a **one-time approval** on first use. This repo opts in
globally via `"enableAllProjectMcpServers": true` in
[`.claude/settings.json`](.claude/settings.json) (reset choices with
`claude mcp reset-project-choices`).

## MCP — managing servers (slide 10)

```bash
claude mcp list                 # all servers + health (billing-data ✔ connected)
claude mcp get billing-data     # scope, command, env — and approval status
```

In-session: `/mcp` opens the interactive server menu (tool counts, auth status).
The `list/get/add/remove` verbs are `claude mcp …` **CLI** subcommands, not `/mcp`
subcommands. Also real: `claude mcp add-json`, `claude mcp serve`,
`claude mcp login|logout <name>`.

## MCP — OAuth flows (slide 11)

**Honest limitation: not demoable offline** — OAuth needs a real remote server and a
browser. What to show instead:

1. Narrate: `/mcp` → select a remote server → "Authenticate" → browser consent →
   token stored (macOS Keychain; Linux/Windows `~/.claude/.credentials.json`,
   mode 0600 — never in `.mcp.json`, never commit tokens).
2. CLI equivalents: `claude mcp login <name>` / `claude mcp logout <name>`.
3. Optional (online, if the class wants it live):
   ```bash
   claude mcp add --transport http linear https://mcp.linear.app/mcp --scope local
   # open claude → /mcp → linear shows "Needs authentication" → authenticate → browser
   claude mcp remove linear -s local
   ```

## MCP — popular servers (slides 12–15)

Walkthrough-only (nothing to install live): source control (GitHub — install it
first), communications (Slack, Linear), data (Postgres — run it **read-only at the
DB-role level**), DevOps (Sentry, Playwright). This repo's live example of a hosted
http server is `context7` (library docs). The read-only advice is *implemented* in
our own server — see the security section.

## MCP — security considerations (slide 16)

The two sqlite servers in `.mcp.json` **are** the security lesson — same database,
two philosophies:

| | `billing-db` (generic) | `billing-data` (ours) |
|---|---|---|
| Tool surface | arbitrary `read_query` SQL | 4 narrow, purpose-named tools |
| Write path | server-dependent | **none** — sqlite opened `mode=ro` ([`mcp_servers/billing_data.py`](mcp_servers/billing_data.py)) |
| Injection | model-written SQL | parameterized queries only |

Point at `_conn()` in the server: read-only is enforced *below* the agent, at the
connection — not by asking the model nicely. Treat third-party MCP servers like
third-party npm packages.

## MCP — writing a custom server (slide 17)

The deck shows TypeScript; this repo is Python, so we used the official Python SDK
(same shape): [`mcp_servers/billing_data.py`](mcp_servers/billing_data.py), ~165
lines, `uv add mcp`.

```python
from mcp.server.fastmcp import FastMCP
mcp = FastMCP("billing-data")

@mcp.tool()
def get_subscription(subject: str) -> dict:
    """Get a tenant's subscription: plan, seats, unit price, and amount due per cycle."""
    ...
mcp.run()   # stdio
```

Docstring → tool description; type hints → `inputSchema`. Money follows the repo
rules: integer cents internally, `Decimal` strings at the edge. Live demo in Claude:

```
Using only the billing-data MCP tools: what is alice's subscription and what's our total outstanding revenue?
```

Expected: two tool calls (`get_subscription`, `revenue_summary`), answer quotes
`"45.00"` per cycle and `"438.99"` outstanding — Decimal strings, never floats.
(SDK note: `mcp` 1.x exposes `FastMCP`; the SDK's main branch renames it `MCPServer`.)

---

## Skills — what a Skill is (slide 18)

```bash
find .claude/skills/billing-audit -type f
```

```
.claude/skills/billing-audit/SKILL.md                      ← entry point
.claude/skills/billing-audit/references/audit-checklist.md ← loaded on demand
.claude/skills/billing-audit/examples/sample-report.md     ← loaded on demand
```

A Skill is a **directory bundle**: one capability, instructions + references +
examples. Contrast with the two Session-1 skills that are a lone `SKILL.md`
(`add-billing-endpoint`, `legacy-export`).

## Skills — `SKILL.md` format (slide 19)

Open [`.claude/skills/billing-audit/SKILL.md`](.claude/skills/billing-audit/SKILL.md).
Field tour, each mapped to a live artifact in this repo:

| Frontmatter field | Demonstrated by |
|---|---|
| `description` | billing-audit (what + when + **what it's NOT for**) |
| `argument-hint` | billing-audit (`[subject — omit to audit all tenants]`) |
| `allowed-tools` | billing-audit — **pre-approves** `Bash(sqlite3 *)` while active |
| `disable-model-invocation` | `legacy-export` — its description is *absent* from context; only `/legacy-export` runs it |
| (invocation name) | comes from the **directory name**, not the `name:` field |

⚠ `allowed-tools` **pre-approves; it does not restrict** (the restricting field is
`disallowed-tools`) — the deck has this backwards. And precedence is real: this
repo's `settings.json` now has `Bash(sqlite3 *)` under `ask` (Session-4 layer), and
**`ask` outranks the skill's pre-approval** — so expect one permission prompt during
the audit demo. (Verified: headless runs get blocked by the `ask`; an explicit CLI
`--allowedTools "Bash(sqlite3 *)"` outranks it again. deny > ask > allow.)

## Skills — how Skills get loaded (slide 20)

Progressive disclosure, three visible levels:

1. **Always in context:** every skill's name + description (check `/context` — the
   Skills row). Not a similarity search — *all* descriptions are loaded; Claude picks.
2. **On invoke:** the SKILL.md body (then it stays for the session).
3. **On demand:** `references/` and `examples/` — only when the body sends Claude there.

Demo: run `/context`, note the Skills figure; invoke the audit (the authoring
section below); run `/context` again — the body + the two support files have joined.

## Skills — token economics (slide 21)

The mechanism is real, the deck's numbers are illustrative. What the docs actually
specify: descriptions are capped at **1,536 chars** in the listing; the listing
budget scales at **~1% of the context window**; `/doctor` estimates the real cost.
The point stands: 3 project skills cost a few hundred always-on tokens; their
bodies cost nothing until invoked.

## Skills — writing effective descriptions (slide 22)

billing-audit's description does the three jobs the slide asks for — *what* ("audit
the seeded billing database for money-rule violations"), *when* ("when asked to
audit, sanity-check, or validate billing DATA"), *keywords + a negative* ("Not for
reviewing code — that is the money-reviewer agent's job"). The negative matters:
this repo has both a data auditor (skill) and a code auditor (agent), and the
description is the only thing routing between them.

## Skills — authoring + the payoff (slide 23)

billing-audit was authored the slide's way: do the audit manually once (the three
SQL checks), validate, package as a skill, sharpen the description. Now the payoff —
auto-invocation from a plain-language ask:

```
Audit the billing data for money-rule violations
```

Expected: the skill triggers (no `/` needed), runs the three checks from
`references/audit-checklist.md`, and reports **exactly two findings** in the
`examples/sample-report.md` format: invoice **7** (`4499.5`, `typeof = real`) and
invoice **8** (`mallory`, orphan) — and refuses to modify data. Approve the one
`sqlite3` prompt (see slide-18 note).

## Skills — vs static `CLAUDE.md` rules (slide 24)

Both live in this repo — compare directly:

| | [`.claude/rules/money.md`](.claude/rules/money.md) | [`.claude/skills/billing-audit/`](.claude/skills/billing-audit/SKILL.md) |
|---|---|---|
| Loading | every session, every turn | description always; body on invoke |
| Size | ~10 lines | ~30 lines + 2 support files |
| Job | *constraint* ("never float") | *procedure* ("here's the playbook") |

A rule is "always remember"; a skill is "when this comes up, here's how."

---

## Slash commands — custom commands (slide 25)

```
/ask-billing which tenant has the largest outstanding balance?
```

[`.claude/commands/ask-billing.md`](.claude/commands/ask-billing.md): filename →
command name, body → prompt template, `$ARGUMENTS` → everything after the command.
Expected: Claude answers **via billing-data MCP tools only** (the command forbids
raw SQL — least privilege as prompt design), money as Decimal strings.
Note the layering: *command = trigger, MCP = capability.*

Docs update baked in here: commands have **merged into skills** — `.claude/commands/*.md`
still works and takes the same frontmatter as `SKILL.md`; a same-name skill wins.

## Slash commands — arguments (slide 26)

```
/draft-invoice alice 4500
```

[`.claude/commands/draft-invoice.md`](.claude/commands/draft-invoice.md) exercises
everything at once — argument substitution, `bash` preprocessing, file references:

| Syntax | Meaning (verified empirically on this repo) |
|---|---|
| `$ARGUMENTS` | all args as typed |
| `$0`, `$1` | positional — **0-based**: `$0` = *first* arg (deck says `$1 $2`; see corrections) |
| `$ARGUMENTS[0]` | same, explicit form |
| `arguments: [subject, amount]` + `$subject` | named args, mapped by position |
| `` !`date +%Y-%m-%d` `` | runs **before** Claude sees the prompt; output pasted in place |
| `@src/billing/CLAUDE.md` | file inlined into the prompt |

Expected: a JSON payload with `subject: alice`, `amount_cents: 4500`, today's real
date, and the *actual* next free id from billing.db (9, after seeding) — and no DB
write. Try `/draft-invoice alice 45.5` after: it refuses, citing the money rule.

⚠ War story from building this file: writing bang-backtick **anywhere** a line has
whitespace before it — even inside an HTML comment — triggers the preprocessor. A
literal `…` in an explanatory comment got executed as a shell command and silently
killed the whole command run. The escape hatch: only `!` at line start or after
whitespace fires; `KEY=!`…`` stays literal.

---

## Plugins — what they are & the manifest (slides 27–28)

```bash
find agentnet-marketplace/bmad-autopilot -type f | grep -v assets
```

```
agentnet-marketplace/bmad-autopilot/
├── .claude-plugin/plugin.json        ← manifest — the ONLY thing in .claude-plugin/
├── skills/bmad-autopilot/SKILL.md    ← + references/ + assets/ (moved from .claude/skills/)
├── commands/autopilot-status.md
└── agents/trace-auditor.md
```

Classic mistake called out live: components live at the **plugin root**, never
inside `.claude-plugin/`. The manifest itself is minimal —
[`plugin.json`](agentnet-marketplace/bmad-autopilot/.claude-plugin/plugin.json) —
and per current docs even it is optional (`name` is the only required field *if*
present); components are auto-discovered from their folders.

**Where should a plugin-bound skill live?** (the question this repo answers): the
skill was **moved out of `.claude/skills/` into the plugin** — one source of truth.
Installing the plugin is what puts it back in scope, now namespaced. Keeping a copy
in both places would load it twice under two names.

```bash
claude plugin validate ./agentnet-marketplace/bmad-autopilot   # ✔ Validation passed
```

## Marketplaces (slides 29 & 31)

A marketplace is just a directory (or repo) with
[`.claude-plugin/marketplace.json`](agentnet-marketplace/.claude-plugin/marketplace.json):
`name` + `owner` + a `plugins` array whose `source` here is a relative path
(`./bmad-autopilot`). For real team distribution the source is a git repo
(`{"source": "github", "repo": "org/plugin"}`) and the marketplace itself is a
repo you `marketplace add` by `owner/repo`. Demo tip now in the slide notes:
Anthropic's `claude-plugins-official` marketplace comes **pre-registered** with the
install — the `add` command on the slide demonstrates the syntax you'd use for any
*other* marketplace (internal or community). (Slide 30 — "what a real setup looks
like" — is talk-only: ~20 plugins ≈ free, 1 MCP server, rationed hard.)

```bash
claude plugin validate ./agentnet-marketplace                    # ✔ Validation passed
claude plugin marketplace add ./agentnet-marketplace --scope project
claude plugin install bmad-autopilot@agentnet-marketplace --scope project
```

Expected: `✔ Successfully installed plugin: bmad-autopilot@agentnet-marketplace (scope: project)`.
Then show [`.claude/settings.json`](.claude/settings.json): the install wrote
`"enabledPlugins": {"bmad-autopilot@agentnet-marketplace": true}` and registered the
marketplace under `extraKnownMarketplaces`. (Caveat for committing: the CLI records
the marketplace directory as an **absolute path** — fine on one machine, broken for
anyone else who clones. The committed `settings.json` therefore hand-edits it to a
repo-relative `"./agentnet-marketplace"`; if a given CLI build doesn't resolve the
committed relative path, just re-run `claude plugin marketplace add ./agentnet-marketplace
--scope project` locally. For true team-wide distribution, use a git source. Files also
get cached under `~/.claude/plugins/`.)

Verify discovery — all three component types, now namespaced:

```
Is a skill or command from the bmad-autopilot plugin available? Exact names only.
```

Expected: `bmad-autopilot:bmad-autopilot` (skill), `bmad-autopilot:autopilot-status`
(command); `/agents` additionally lists `bmad-autopilot:trace-auditor`.

## Plugin lifecycle (slide 32)

```bash
claude plugin disable bmad-autopilot --scope project   # settings.json flips to false
claude plugin enable  bmad-autopilot --scope project   # …and back to true
# not run here, for reference:
claude plugin uninstall bmad-autopilot --scope project
claude plugin marketplace remove agentnet-marketplace
```

Disable ≠ uninstall: disabled keeps the files, components just don't load — the
right debugging move. Mid-session, apply changes with `/reload-plugins`; during
plugin *development*, skip installing entirely: `claude --plugin-dir ./agentnet-marketplace/bmad-autopilot`.

(Slides 33–35 — the three recommended plugins: Graphify, code-review-graph,
framework integrations — are talk-only; Graphify was installed live back in
Session 1.)

---

## Decision framework — which altitude? (slide 36)

Rule → command → skill → plugin → MCP, lightest that works wins. Every rung has a
live artifact in this repo, and each new artifact carries a "why this altitude"
comment in the file itself:

| Altitude | Artifact here | Why it's at this altitude |
|---|---|---|
| CLAUDE.md rule | `.claude/rules/money.md` | constraint paid every turn — must be always-on |
| Slash command | `/ask-billing` | one-line repeatable trigger, no procedure to teach |
| Skill | `billing-audit` | a *procedure* needed occasionally — body shouldn't cost tokens until then |
| Plugin | `bmad-autopilot` | skill + command + agent that form one capability, versioned & distributable |
| MCP server | `billing-data` | an external *data source* needs a tool surface, not instructions |

Anti-pattern check (slide 37): this repo runs **3** MCP servers — inside the deck's
recommended 4–8 band — and its plugin count is 1, on purpose. Plugins load nearly
free (descriptions only); every MCP tool's *name* sits in the tool list all session
(schemas load on demand) — slide 30's "20 plugins, 1 MCP" setup makes the same point.

---

## Slide corrections (deck vs. current official docs)

Found while verifying every claim against <https://code.claude.com/docs> and testing
on this repo. Deck slide numbers from `RavTech-Session3-MCP-Skills-Plugins.html`.
**Status: all corrections below were applied to the deck (slides + presenter notes)
on 2026-07-10** — kept here as the audit trail of what changed and why. Slide
numbers re-synced 2026-07-13 to the reordered 40-slide deck (SSE/WS fine-print
slide added at 6; managing/OAuth moved to 9–10; token economics now before
descriptions; decision framework moved to 35).

1. **S5–S6 (transports):** WebSocket is not a `claude mcp add --transport` option
   (`http | sse | stdio` only); `"type": "ws"` exists in config JSON only. The
   "header token only, no OAuth" claim for WS isn't in the docs. "HTTP a.k.a.
   streamable-http" ✓ is correct. The deck since gave this fine print its own
   slide 7 (HTTP+SSE deprecated ≠ SSE dead; WS = custom transport outside the spec).
2. **S8 (config & scopes):** there are **three** scopes — local (default),
   project, user — not two. *Local* and *user* both live in `~/.claude.json` (local
   is keyed under the project path). Precedence local > project > user, entries not
   merged. Project `.mcp.json` servers require one-time approval
   (`claude mcp reset-project-choices` / `enableAllProjectMcpServers`). Also
   `${VAR:-default}` expansion is supported and worth teaching (slide shows only
   `${VAR}`).
3. **S9 (managing):** `/mcp` is an interactive menu; `enable · disable · reconnect`
   are not documented `/mcp` subcommands. The CLI list should include
   `claude mcp add-json`, `login`, and `reset-project-choices`.
4. **S10 (OAuth):** `claude mcp logout <server>` ✓; the deck omits its counterpart
   `claude mcp login <server>` (useful for headless setups).
5. **S18 (SKILL.md):** two errors. (a) `allowed-tools` **pre-approves** tools; it
   does not restrict — the restricting field is `disallowed-tools`. (b) The
   invocation name comes from the **directory name**; frontmatter `name` is display
   only. Also: all frontmatter fields are optional, and the current field set is
   much larger (`when_to_use`, `context: fork`, `agent`, `paths`, `model`,
   `effort`, `user-invocable`, `hooks`…).
6. **S19 (loading):** there is no similarity ranking with "top matches' bodies
   loaded". **All** skill descriptions are always in context; Claude picks one; only
   the *invoked* skill's body loads (and then stays for the session).
7. **S20 (token economics):** the ~50/~2,000-token figures are fine as
   illustration, but the documented mechanics are: description+when_to_use capped at
   **1,536 chars** in the listing, listing budget ≈ **1% of the context window**,
   and `/doctor` reports the actual cost.
8. **S25 (arguments):** `$N` positional args are **0-based** — `$0` is the first
   argument, `$1` the second (verified empirically on this repo; `$2` with two args
   is empty). The deck's `$1 $2 …` reads as 1-based. Named `arguments: [file_path]`
   → `$file_path` ✓ correct (list of names, mapped by position). Worth adding:
   `$ARGUMENTS[N]` indexed form, and the `!`-preprocessing whitespace rule (only
   fires at line start / after whitespace).
9. **S27 (plugin.json):** the manifest itself is optional (components are
   auto-discovered even without it); `name` is required only if the file exists.
   `author` is an **object** (`{"name": …, "email": …}`), not a string as shown.
10. **S31 (lifecycle):** "old version cached for rollback" is not documented.
    Documented and more useful live: `/reload-plugins` (apply changes mid-session),
    `claude --plugin-dir <path>` (dev-load without installing), and
    `claude plugin uninstall --keep-data`.
11. **S24 (converged) ✓ / S4 (Anthropic, Nov 2024) ✓ / S22 (`claude plugin init`) ✓ /
    S28 (`/plugin`, `name@marketplace`) ✓** — verified correct as-is.
