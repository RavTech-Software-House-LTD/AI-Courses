# Session 1 — As-Built Map

**Deck:** `RavTech-Session1-Foundations.html` (the deliverable; the `.pptx` is legacy reference).
**Audience:** devs, new to agentic engineering. **Rich but concise.**
**Slides EN · speaker notes HE (`.notes-src`) · live Zoom cohort.**
**48 sections** = cover + 46 content + closing. 9 topics (stepper) / 6 agenda groups.

> This file now describes the deck **as it stands**, not a forward plan. The original
> rebuild blueprint (old `s1…s42` pptx → new mapping) is in git history if needed.

**Companion HTML (instructor screen-shares live):**

- `RavTech-ContextMap.html` — built ✓; hooked from slide 27 ("Where context lives").
- `../syllabus/RavTech-8-Levels-Overview.html` — reused; hooked from slide 5 ("Maturity model").
- `How-Graphify-Works.html` — present in folder, **not yet hooked** from any Graphify slide.
- `RavTech-AgentLoop.html` — **not built**; slide 9 ("The agent loop") is inline.

**Preserved assets:** `assets/context-screenshots/context-shot-1.jpeg`, `-2.png`, `-3.png`
— the real `/context` shots → slide 26.

**Demo sandbox (separate repo):** the live coding sandbox is a **standalone git repo**,
`demo-billing-api` (local `~/repos/demo-project`) — kept **outside** this content repo so its
uv/FastAPI build and its `/context` readout stay clean (in-tree, this repo's `CLAUDE.md` +
`@`-imported slide rules would bleed into the demo's window). It mirrors the slide examples:
`validateToken()` across 5 callers (slide-24 tree), slide-30 `CLAUDE.md`. Live scripts live in
the repo — `DEMOS.md` (small-repo concepts) + `SCALE-DEMOS.md` (Graphify on a large OSS repo).
Session-1 baseline tagged `session-1`; add the GitHub URL here once pushed.

---

## Topics (the `TOPICS` array — single source of truth for stepper + overview)

`Agentic Engineering` · `Course info` · `Claude Code` · `Prompt Engineering` ·
`Prompting Best Practices` · `Context Ceiling` · `Context Engineering` · `Graphify` · `Wrap-up`

The learner-facing **Agenda** (slide 7) folds these into 6 parts:
Intro · Claude Code · Prompt engineering · Prompting best practices ·
Context engineering (subsumes Context Ceiling) · Graphify.

---

## Verified fact-fixes (baked into the slides — keep canonical)

- Auto-memory lives at `~/.claude/projects/<slug>/memory/MEMORY.md` (first 200 lines / 25KB), **not** `.claude/auto/*`. On by default; `/memory` toggles it. No `/memory list` / `/memory toggle-auto`.
- Memory precedence: **Managed policy → User → Project → Local**; concatenated, recency-weighted; only managed policy is hard-enforced.
- Plan Mode **presents the plan inline** for approval — does NOT auto-write `plans/*.md`. (Reframe: "ask it to save the plan.")
- Window size is a **model** property (Sonnet ≈200K, Opus ≈1M); caching ≠ bigger window.
- Install: `curl -fsSL https://claude.ai/install.sh | bash`; `brew install --cask claude-code`.
- Graphify: `pip install graphifyy` / `uv tool install graphifyy` (CLI `graphify`); quickstart `/graphify .` → `graphify-out/` (`graph.html`, `GRAPH_REPORT.md`, `graph.json`); repo `github.com/safishamsi/graphify` ✓.

---

## Slide map (`#` = deck position, cover = 1)

| # | Topic (kicker) | Title (subtopic) | Notes |
|--|--|--|--|
| 1 | — | **Cover** | "Foundations: Prompts, Claude Code & Context" · Session 1 of 5 (hero) |
| 2 | Agentic Engineering | What is an agent? | |
| 3 | Agentic Engineering | Definition | |
| 4 | Agentic Engineering | Paradigm shift | |
| 5 | Agentic Engineering | Maturity model | dark · ↗ 8-Levels overview; today = Levels 1–3 |
| 6 | Course info | Course roadmap | the 5-session arc |
| 7 | Course info | Agenda | the 6-part framing |
| 8 | Claude Code | Introduction | |
| 9 | Claude Code | The agent loop | dark · (AgentLoop companion not built — inline) |
| 10 | Claude Code | Installation | |
| 11 | Claude Code | IDE integration | |
| 12 | Claude Code | Slash commands | |
| 13 | Claude Code | Configuration (`settings.json`) | permissions/defaultMode, model/effort, hooks |
| 14 | Claude Code | Anatomy of a session | dark |
| 15 | Claude Code | Plan Mode (what & when) | inline plan, not a file |
| 16 | Claude Code | Plan Mode (enforcement) | dark · Shift+Tab×2; read-only enforced |
| 17 | Prompt Engineering | The core skill | model-agnostic |
| 18 | Prompt Engineering | Anatomy of a prompt | role · context · task · constraints · format · examples |
| 19 | Prompt Engineering | Vague vs. engineered | same task, two prompts |
| 20 | Prompting Best Practices | Seven techniques | specific · multishot · role · XML · think · long-data-first · chain |
| 21 | Prompting Best Practices | Claude Code tips | dark |
| 22 | Prompting Best Practices | Anti-patterns | |
| 23 | Context Ceiling | The core problem | the motivating problem |
| 24 | Context Ceiling | Worked example | dark · reveal missed callers |
| 25 | Context Engineering | The principle | cheapest mechanism that guarantees presence |
| 26 | Context Engineering | See it (`/context`) | **3 real screenshots** |
| 27 | Context Engineering | Where context lives | ↗ Context Map companion |
| 28 | Context Engineering | When context loads | dark |
| 29 | Context Engineering | `CLAUDE.md` (constitution) | README vs CLAUDE.md |
| 30 | Context Engineering | `CLAUDE.md` structure | |
| 31 | Context Engineering | Rules (scope) | always-on vs `paths:` glob = token saver |
| 32 | Context Engineering | Memory hierarchy | dark · precedence fixed; no "auto" layer |
| 33 | Context Engineering | Auto-memory | path + `/memory` fixed |
| 34 | Context Engineering | Skills | name+desc up front, body on invoke |
| 35 | Context Engineering | MCP | names up front, schemas deferred; `/mcp` |
| 36 | Context Engineering | Subagents | dark · isolated window; only summary returns |
| 37 | Context Engineering | Custom agents | `.claude/agents/`; deep dive → S5 |
| 38 | Context Engineering | `/compact` | dark · auto + manual; keeps recent + CLAUDE.md |
| 39 | Context Engineering | What to add & cut | the manage decision |
| 40 | Context Engineering | Anti-patterns & tests | rule-writing tests |
| 41 | Context Engineering | Rules compound (→ S2) | dark · bridge |
| 42 | Graphify | The problem (beyond grep) | grep doesn't scale |
| 43 | Graphify | How it works | dark |
| 44 | Graphify | Install & use | `pip install graphifyy`, `/graphify .`, `graphify-out/` |
| 45 | Graphify | When it pays off | |
| 46 | Wrap-up | Key takeaways | dark · aligned to the 6 parts |
| 47 | Wrap-up | Homework (~3–4 h) | |
| 48 | — | **Closing** | section · → Session 2; "47 / 47" footer is off by one (48 slides) |

---

## Companion: `RavTech-ContextMap.html`

The §"Context Engineering" flagship — a standalone, scroll-driven **interactive page**
(not a slide deck) the instructor screen-shares live. Hooked from **slide 27** ("Where
context lives"). Single-file HTML, vanilla JS, Google Fonts (Heebo / JetBrains Mono) the
only CDN dep; reuses the RavTech brand tokens (navy `#0a1f3d` / cyan `#00c8ff` / orange
`#ff7a00`). Eyebrow: "Session 1 · Context Engineering".

**Thesis:** every answer is shaped by exactly what's in the window that turn — learn to
**see it**, know **where each byte comes from**, and decide **what to add/cut and when**.

Four bands (the hero chips):

1. **See it — what's in the window.** A live, model-toggled `/context` readout: **Sonnet ·
   200K** vs **Opus · 1M** swaps the budget and re-renders an animated category bar +
   hoverable legend. Categories: System prompt · MCP tools · Custom agents · Memory files ·
   Skills · Messages · Autocompact buffer · Free space. **Myth-check** callout: a bigger
   window is a property of the *model*, not prompt caching.
2. **Locate it — where every byte lives on disk.** Two-column filesystem map, **global
   `~/.claude/`** vs **project `./.claude/`**; click any file → detail panel. Full inventory
   in *Section 2* below.
3. **Time it — when each thing loads.** Two columns: **session start** (paid every turn) vs
   **on demand** (free until triggered). Full inventory in *Section 3* below.
4. **Manage it — what to add, cut, and when.** Six levers — `/context` (monitor) ·
   `/compact` (compress) · `/clear` (reset) · `paths:` (scope rules) ·
   `disable-model-invocation` (hide skills) · `subagent` (offload).

### Section 2 — where every byte lives (filesystem map)

Each file's badge tells you **when it enters the window**: `SESSION START` (always there),
`ON-DEMAND` (only when needed), or `NOT IN CONTEXT` (state/cache, never costs tokens).

**Global — `~/.claude/` (applies to every project on this machine):**

| File / folder | Location | Loads | Cost | Purpose & use |
| --- | --- | --- | --- | --- |
| `CLAUDE.md` | `~/.claude/CLAUDE.md` | session start · memory | ~1.5k | Personal, cross-project instructions. Injected every session and re-injected after `/compact` — keep it lean; every line is paid each turn. |
| `settings.json` (+ `settings.local.json`) | `~/.claude/settings.json` | never | — | Harness config: permissions, default model/effort, hooks, enabled plugins, env. Changes behavior; its JSON is never placed in the context window. |
| `rules/` | `~/.claude/rules/` (`context7.md`, `playwright.md`) | session start · memory | ~0.4k ea | Modular global instructions, split from CLAUDE.md by topic. No `paths:` = always-on; add a `paths:` glob → loads only when a matching file is read. |
| `skills/` | `~/.claude/skills/<name>/SKILL.md` (`graphify`, `hebrew-docx`, `huashu-design`, `notebooklm`) | session start · skills | name+desc | Capability packs (folder + `SKILL.md` each). Only name+desc load up front; the body loads **on invoke**. Many enabled skills → category balloons. |
| `commands/` | `~/.claude/commands/<name>.md` (`push.md`) | on demand | on use | Custom `/commands` (saved prompts/workflows). Body loads only when you run it. |
| `agents/` | `~/.claude/agents/<name>.md` | session start · agents | name+desc | Reusable subagents. Name+desc load so Claude can route; full def runs in its own window. Optional folder; deep dive in Session 5. |
| `projects/<slug>/memory/` | `~/.claude/projects/<slug>/memory/MEMORY.md` | session start · memory | first 200 lines / 25KB | **Auto-memory** — Claude's own per-project notes (one file per fact + `MEMORY.md` index). On by default; `/memory` toggles. Not `.claude/auto/*`. |
| `output-styles/` | `~/.claude/output-styles/<name>.md` | session start · system | reshapes prompt | Rewrites the system-prompt behavior section (e.g. Explanatory / Learning). Switch with `/output-style`; applies at high weight. |
| `plugins/` | `~/.claude/plugins/` (`installed_plugins.json`, `marketplaces/`) | never | — | Downloaded plugin code + marketplaces (bulk of `~/.claude` size). Only a plugin's skills/agents/commands reach context; the code never does. |
| `projects/` · `sessions/` · `file-history/` · `shell-snapshots/` | `~/.claude/{…}/` | never | — | Runtime state — transcripts, undo snapshots, shell env. ~30-day retention; never in the window. |

**Project — `./.claude/` + repo root (this repo only, shared via git):**

| File / folder | Location | Loads | Cost | Purpose & use |
| --- | --- | --- | --- | --- |
| `CLAUDE.md` | `./CLAUDE.md` (repo root) | session start · memory | ~0.3k | The project constitution. Concatenated **after** the global CLAUDE.md (closer to the work = read last = higher recency weight). Committed → team-shared. |
| `.claude/rules/` | `./.claude/rules/` (`slide-theme`, `slide-titles`, `chat-window`, `slide-navigation`, `verify-facts`, `course-structure`) | session start · memory | ~0.3k ea | Team-shared, topic-scoped rule files committed with the repo. Same always-on vs `paths:`-scoped behavior as global rules. |
| `.claude/settings.local.json` | `./.claude/settings.local.json` | never | — | Machine-local overrides for this repo (gitignored). Never enters context. |
| `.claude/skills/` · `.claude/agents/` | `./.claude/skills/` · `./.claude/agents/` | session start · skills | name+desc | Project-scoped skills/agents, committed and team-shared. Same load model as global. *(Optional — none committed in this repo yet.)* |
| `.mcp.json` | `./.mcp.json` (repo root) | session start · mcp | tool names | Declares project MCP servers (external tool providers — DBs, browsers, APIs). Tool **names** up front; full schemas **deferred** until a tool is called. Manage with `/mcp`. |
| nested `./*/CLAUDE.md` | e.g. `./frontend/CLAUDE.md` | on demand | on file read | Monorepo sub-tree rules. Loads only when you touch a file in that subtree. |

### Section 3 — when each thing loads (load timing)

The core mental model: push as much as possible from the left column into the right.

**Loaded at session start** — in the window from turn one; paid every turn, even after `/compact`:

| Item | Source | Note |
| --- | --- | --- |
| System prompt | built-in (the harness) | Claude Code's own instructions + tool definitions |
| `CLAUDE.md` | `~/.claude/CLAUDE.md` + `./CLAUDE.md` | concatenated, recency-weighted |
| Rules (always-on) | `~/.claude/rules/` + `./.claude/rules/` | files with no `paths:` frontmatter |
| Auto-memory | `~/.claude/projects/<slug>/memory/` | first 200 lines / 25KB of `MEMORY.md` |
| Skills (name+desc) | `~/.claude/skills/` + `./.claude/skills/` | descriptions of every enabled skill |
| Agents (name+desc) | `~/.claude/agents/` + `./.claude/agents/` | so Claude can route to them |
| MCP tool names | `./.mcp.json` | schemas stay deferred |
| Autocompact buffer | reserved by the harness | reserved headroom |

**Loaded on demand** — zero cost until something triggers it:

| Trigger | Source | Loads when… |
| --- | --- | --- |
| `paths:` rule | `rules/*.md` with a `paths:` glob | a matching file is read |
| `SKILL.md` body | `skills/<name>/SKILL.md` | the skill is invoked |
| `/command` body | `commands/<name>.md` | you run the command |
| MCP tool schema | from the MCP server (`.mcp.json`) | that tool is used |
| File reads / output | any file / shell in the repo | the tool runs |
| Subagent summary | `agents/<name>.md` | it finishes (runs in its own window) |
| Nested `CLAUDE.md` | `./<dir>/CLAUDE.md` | a file in that subtree is read |

The window-bar percentages, filesystem entries, and load-timing lists are all driven by
data objects in the page's `<script>` (`STATES`, `GLOBAL`/`PROJECT`, `WHEN`) — edit those,
not the markup, to keep numbers current.
