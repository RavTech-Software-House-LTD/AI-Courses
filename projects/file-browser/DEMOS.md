# DEMOS.md — live-demo runbook (Levels 1–3 + Level 4 Compounding)

Every non-SDD slide of the combined RavTech *Agentic Engineering* deck (8
Levels, 235 slides) has a live counterpart in this repo. This file covers
**Levels 1–3** (slides 1–46: Claude Code, prompting, context engineering,
Graphify) and the **Compounding** block of Level 4 (slides 92–95). The other
levels have their own runbooks: `LEVEL5-WALKTHROUGH.md` (Level 5),
`LEVEL6-WALKTHROUGH.md` (Level 6), `LEVEL7-WALKTHROUGH.md` (Level 7),
`LEVEL8-WALKTHROUGH.md` (Level 8).

Slide numbers are the combined deck's (cover = 1).

---

## 0. Before class

```bash
cd projects/file-browser
npm install                       # deps incl. @modelcontextprotocol/sdk ^1.30 (the custom MCP server)
npm run check                     # typecheck + oxlint --deny-warnings + parity → all green
npx -y @modelcontextprotocol/server-filesystem --help >/dev/null 2>&1 || true   # pre-warm the fs-raw MCP download
pip install graphifyy && graphify install   # Graphify (two y's); CLI + skill are `graphify`; pipx if pip is externally-managed
npm run dev                       # http://localhost:5173 — keep a tab open for Plan-Mode/UI demos
claude auth status                # logged in? (`claude auth login` if not)
```

**Launch Claude from this folder** (`cd projects/file-browser && claude`).
This folder's `.claude/` (settings, rules, skills, agents, commands) and
`.mcp.json` are read from the working directory. Because the folder sits inside
the `AI-Courses` git repo, two more things load: the *ancestor*
`AI-Courses/CLAUDE.md` (CLAUDE.md loads from cwd and every directory above it)
and the git-root `AI-Courses/.claude/rules/`. `/context` therefore shows two
project CLAUDE.md files and extra rules; auto-memory is per-repo; `claude plugin
list` may also show plugins enabled in user settings. Say so — it is the memory
hierarchy in action (slide 30). For a "clean" readout, copy the folder outside
the course repo.

### Reset protocol

Demos edit files. Planted states are **patches**, applied and reversed with
plain `patch` from this folder:

```bash
patch -p1 < demo/<name>.patch        # plant
patch -R -p1 < demo/<name>.patch     # un-plant
git -C ../.. status --short projects/file-browser   # confirm clean (parent repo tracks this folder)
```

| Patch | Plants | Caught by | Slides |
| --- | --- | --- | --- |
| `demo/layer-violation.patch` | `import … from 'react'` into `src/lib/format.ts` (used, so **tsc and oxlint stay green**) | `post-edit-check.mjs` hook · `architecture.md` rule · `layer-reviewer` agent | 28, 154, 200 |
| `demo/red-parity.patch` | files sort above folders in `entryOrder.ts` (tsc/oxlint green) | `npm test` · `stop-gate.mjs` | 146, 152, 185 (`/goal` target) |
| `demo/banned-api.patch` | `localStorage.setItem` in `appReducer.ts` | `post-edit-check.mjs` · `/code-review` | 154, 167, 168 |
| `demo/kind-violation.patch` | `'children' in node` instead of `node.kind` in `TreeRow.tsx` (AD-18; **every gate stays green**) | `/spine-sweep` (kind-discriminant) · `layer-reviewer` agent | Level 7: 89 |
| `demo/hardcoded-color.patch` | `#FFFFFF` in `detail.css` | `post-edit-check.mjs` · `styles.md` · `design-tokens` MCP `find_hardcoded_colors` | 116, 154 |

Never "fix" a planted state in the committed code — un-plant it.

---

## 1. Levels 1–3 — slide → demo

### Claude Code (slides 8–15)

| Slide | Demo |
| --- | --- |
| 8 Introduction · 10 Installation | `claude --version` · `claude doctor` (install health + settings validation only) · `claude auth status`. In-session `/doctor` is the full checkup (MCP, skills, plugins, context cost). `/model` → Sonnet/Opus/Haiku/Fable; this repo pins `"model": "opus"` in `.claude/settings.json`. |
| 9 The agent loop · 14 Anatomy of a session | Prompt: **"Add a one-line doc comment above `formatPixels` in src/lib/format.ts."** Watch `⏺ Read → ⎿ → ⏺ Edit → ⎿`, the inline diff, the status bar. The **PostToolUse audit hook** fires silently — `tail -1 logs/agent-audit.jsonl` afterwards. |
| 11 IDE integration | Open the folder in VS Code; same settings, memory and MCP servers in the panel (a subset of slash commands). |
| 12 Slash commands | `/help` · `/init` (on a throwaway copy — this repo has a CLAUDE.md) · `/clear` · `/model` · `/resume` · `/memory` · `/context` · `/compact` · `/mcp` · `/agents` (prints a reminder to ask Claude — no wizard since v2.1.198). Custom ones here: `/demo-refactor` `/explain-ad` `/new-component` `/codify` `/a11y` — authored in `.claude/commands/` (still works; `.claude/skills/` is the preferred home). |
| 13 Configuration | Three scopes side by side: `~/.claude/settings.json`, `.claude/settings.json` (committed: model, effortLevel, permissions, hooks, env, plugins), `.claude/settings.local.json.example` (copy to `.local.json`, gitignored). `/config`. |
| 15 Plan Mode | `/plan` (or Shift+Tab until the bar reads *plan mode on*) → **"Implement keyboard navigation for the tree (cut story 1.7): roving tabindex, ↑↓←→ Enter, drive `focusedPath`."** Plan enumerates `TreeRow.tsx`, `SidebarTree.tsx`, `appReducer.ts` (`focusedPath` already exists), `App.tsx`. Reads and exploratory shell run; Write/Edit stay blocked until you approve. Reject — it stays a plan. |

### Prompt Engineering (slides 16–21)

| Slide | Demo |
| --- | --- |
| 17 Anatomy of a prompt | `cat .claude/commands/demo-refactor.md` — the six layers are literally XML-tagged: `<role> <context> <task> <constraints> <format> <examples>`. |
| 18 Vague vs engineered | Run **"fix the lookup in my code"** (watch it flail), `/clear`, then `/demo-refactor`. |
| 19 Seven techniques | One each on real files: be specific (`formatSize(0)`), multishot (`<example>` pairs from `format.ts` comments), role (a11y reviewer on `TreeRow.tsx`), XML tags (the command above), let it think ("list every `findFileByPath` call site first"), chain (list → change caller #1), data first (paste `types.ts`, then ask). |
| 20 Tips · 21 Anti-patterns | "make the edits" not "suggest"; reference `src/lib/detail/registry.ts` by path; "follow `imageDetail.ts`"; plan first; `/clear` between tasks. |

### Context Ceiling (slides 22–23)

| Slide | Demo |
| --- | --- |
| 22 The core problem | `/context` right after start — everything in the window is paid every turn. |
| 23 Worked example | **"Rename the `kind` discriminant to `nodeType` everywhere."** `grep -rn "\.kind\b\|kind ===" src checks` → 14+ sites across `types.ts`, `fileKind.ts`, `findNode.ts`, `entryOrder.ts`, `TreeRow.tsx`, `SidebarTree.tsx`, `appReducer.ts`, `checks/`. On this small repo Claude finds all of them — that *success* is the contrast with the large-repo miss on the slide. Do not accept the rename. |

### Context Engineering (slides 24–39)

| Slide | Demo |
| --- | --- |
| 25 `/context` | Walk the categories: system · MCP (3 servers) · agents (5) · memory (CLAUDE.md ×2 + `architecture.md`) · skills (33 dirs = 4 hand-written + 29 BMAD — 32 descriptions visible; note the cost) · messages. |
| 26 Where context lives | `find .claude -maxdepth 2 -not -path '*/skills/bmad-*'` + `ls .mcp.json CLAUDE.md src/lib/CLAUDE.md`. |
| 27 When context loads | Paid every turn: `CLAUDE.md`, `.claude/rules/architecture.md`, skill/agent *descriptions*, MCP tool *names*. On demand: `sources.md` / `styles.md` (paths), any SKILL.md body, `src/lib/CLAUDE.md`, MCP schemas. Prove it with the next three rows. |
| 28 CLAUDE.md | `cat CLAUDE.md` — Forbidden → Conventions → Stack → Commands → Open questions; primacy. Contrast `README.md` (the human "what"). CLAUDE.md is read once per session: a mid-session edit applies on the next `/clear`, `/compact` or restart. |
| 29 Rules | `.claude/rules/architecture.md` has no frontmatter → visible in `/context` from turn one. `.claude/rules/sources.md` has `paths: ["src/lib/sources/**"]` → absent. Ask **"Read src/lib/sources/pickFolder.ts and summarize the capability check."** → `/context` again: `sources.md` is now loaded. |
| 30 Memory hierarchy | `/context` (Memory files) → user + project (two CLAUDE.md: this one and the ancestor). Then **"Read src/lib/format.ts"** → `src/lib/CLAUDE.md` appears as the lazy subfolder layer. `/memory` lists the locations (including files that don't exist yet) and opens them — `/context` is the one that shows what actually loaded. `CLAUDE.local.md` is gitignored (show `.gitignore`). Managed policy: mention the path, cannot show. |
| 31 Auto-memory | `/memory` lists `~/.claude/projects/<slug>/memory/MEMORY.md` and toggles auto-memory (first 200 lines / 25 KB load). |
| 32 Skills | `/context` shows `add-detail-handler` and `architecture-audit` descriptions but **not** `generate-fixture` (`disable-model-invocation: true`). Type `/generate-fixture` — it still runs. |
| 33 MCP | `/mcp` → `design-tokens` (custom, 3 narrow tools), `fs-raw` (broad), `context7` (HTTP). Names loaded, schemas deferred; `/context` shows the per-server token cost. Full treatment in `LEVEL5-WALKTHROUGH.md`. |
| 34 Subagents · 35 Custom agents | `patch -p1 < demo/layer-violation.patch`, then **"Use the layer-reviewer agent to review src/lib."** (or `@agent-layer-reviewer review src/lib`). Own window via the `Agent` tool, short summary back, flags `format.ts` importing react. `cat .claude/agents/layer-reviewer.md` — `tools: Read, Grep, Glob` is what makes it read-only. Un-plant. |
| 36 `/compact` vs `/clear` | `/compact focus on the layer review` → token count drops, CLAUDE.md is re-read from disk and re-injected. `/clear` → gone. |
| 37 Anti-patterns & tests | Open `architecture.md`; run each rule through the three questions. Rule 5 carries a dated **Reason:** line — that is slide 94. |
| 38 What to add & cut | Recap: `/context` · `/compact` · `/clear` · `paths:` · `disable-model-invocation` · subagent offload — each already shown above. |
| 39 Rules compound | Bridge to §2 below. |

### Graphify (slides 40–43)

```bash
grep -rn "kind" src | wc -l                 # slide 40 — grep is flat and unranked
# slide 42 — build the graph (inside Claude Code: `/graphify src`; the CLI form is `graphify src`)
#            → src/graphify-out/ (graph.html · GRAPH_REPORT.md · graph.json; gitignored)
open src/graphify-out/graph.html             # god nodes: TreeNode, fileKind, appReducer; communities: sources / detail / components
graphify query "what calls findFileByPath" --graph src/graphify-out/graph.json    # omit a trailing "?" — the matcher misses it
graphify explain "sources" --graph src/graphify-out/graph.json
# slide 41 — `graphify src --update` re-extracts changed files only; `--watch` auto-syncs
```

Slide 43: this repo is ~3.4K LOC — say why the payoff is real only above ~50K
LOC and on tightly coupled code; here it is a demonstration of mechanics.

---

## 2. Level 4 — Compounding only (slides 92–95)

Everything else in Level 4 (Spec Kit, BMAD, EARS, TEA — slides 47–91) is not
in this runbook: the BMAD slides' live path (BMAD builds a PDF viewer in this
folder) is in the deck's Level 4 notes and its D-key demo,
`course/syllabus/RavTech-L4-Live-Demo.html`. The BMAD run that *built* this app
is in `_bmad-output/`, which is written by the BMAD workflows (`bmad-*` skills)
— change it through one, never by hand (`CLAUDE.md` §1).

| Slide | Demo |
| --- | --- |
| 92 Lessons that improve every future session | `git -C ../.. log --oneline -- projects/file-browser \| head -25` — read the Story 1.3 review-fix commits, then show where each lesson ended up: `.claude/rules/architecture.md` §5, `src/lib/CLAUDE.md` (the `.ts` convention), `checks/adapter-parity.ts`. |
| 93 PLAN → DELEGATE → ASSESS → CODIFY | Live loop on one bug: PLAN — Plan Mode with `demo/red-parity.patch` applied; DELEGATE — the `core-dev` agent (spawned via the `Agent` tool) fixes `entryOrder.ts`; ASSESS — `npm test` + `layer-reviewer`; CODIFY — `/codify "folders must sort before files in both adapters; a comparator lives only in entryOrder.ts"`. |
| 94 CODIFY — the critical step | Before/after: a vague rule ("keep the adapters consistent") vs `architecture.md` §5 — specific statement, Bad/Good code, `Reason: codified 2026-09-09 from commit b986a40`. `/codify` produces exactly that shape. Anti-patterns: skipping ASSESS, generic rules, stale rules (prune monthly). |
| 95 BMAD makes the loop first-class | The "build your own leverage" idea maps to plain files here: `.claude/agents/*.md`, `.claude/workflows/spine-sweep.js` (Level 7). |

---

## 3. The abstraction ladder in one screen (closing Levels 1–3 or opening Level 5)

| Rung (lightest first) | Live file |
| --- | --- |
| CLAUDE.md rule | `.claude/rules/architecture.md` |
| Slash command | `.claude/commands/explain-ad.md` |
| Skill | `.claude/skills/architecture-audit/` |
| Plugin | `marketplace/a11y-toolkit/` |
| MCP server | `mcp_servers/design-tokens.ts` |
