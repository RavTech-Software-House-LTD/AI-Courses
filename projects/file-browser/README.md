# File Browser

> **README vs CLAUDE.md** (Levels 1–3): this file explains **what** the project is,
> for humans; `CLAUDE.md` prescribes **how** the agent works here, and
> `CONTRACT.md` says what it may, must ask, and must never do.

A browser-only file explorer. Pick a folder from your own machine and browse
its full nested structure as a Finder-style tree, with file metadata — and
image dimensions and EXIF — in a detail pane beside it.

Everything happens inside the tab. There is no server, no network request at
runtime, and no persistence: reloading the page returns the app to its cold
open. Folders are opened read-only, so you are never asked for write access.

## Requirements

Node.js `^20.19.0 || >=22.12.0` (the range Vite 8 supports).

## Commands

```bash
npm install     # install dependencies
npm run dev     # start the dev server
npm run build   # type-check and build to dist/
npm run lint    # run oxlint
npm run preview # serve the built output
```

`npm run lint` is oxlint's default reporting mode and exits 0 even with
warnings outstanding; `npx oxlint --deny-warnings` is the form that actually
gates.

The walk has one committed regression check, which runs on Node with no test
framework and no extra dependency:

```bash
node --experimental-strip-types checks/adapter-parity.ts
```

It asserts AD-22's ordering and dot-entry rules, that both folder-source
adapters build an identical tree from the same folder, and that the File System
Access walk survives an unreadable subdirectory and a cycle. See the header of
`checks/adapter-parity.ts` for what it can and cannot cover.

## Layout

```
index.html
checks/           the walk's regression check (outside tsconfig's `include`)
src/
  main.tsx        mount only
  App.tsx         app shell
  styles/         tokens.css (design tokens) + app.css (all component styling)
  state/          the single application store
  lib/            framework-free core, plus sources/ and detail/
  components/     presentational React components
```

Design values live in `src/styles/tokens.css` and nowhere else; component
styles read them through `var(--token)`.

`src/lib/README.md` records the dependency-direction rule that keeps the core
framework-free — read it before adding anything under `src/lib/`.

## Live-demo layer (the course's real payload)

Besides being a working file explorer, this repo carries a complete Claude Code
context-engineering + harness layer so every non-SDD slide of the RavTech
*Agentic Engineering* course (the combined 8-Levels deck) can be shown running
here:

| Runbook | Covers |
| --- | --- |
| `DEMOS.md` | setup, reset protocol, planted states; Levels 1–3 (Claude Code, prompting, context engineering, Graphify) + Level 4's Compounding block |
| `LEVEL5-WALKTHROUGH.md` | Level 5 — MCP · Skills · Slash commands · Plugins & marketplaces · the decision ladder |
| `LEVEL6-WALKTHROUGH.md` | Level 6 — Hooks · Permission modes · Governance · Cost |
| `LEVEL7-WALKTHROUGH.md` | Level 7 — headless · `/goal` · `/loop` · Dynamic Workflows (slides 82–91, run on 2.1.323) |
| `LEVEL8-WALKTHROUGH.md` | Level 8 — Agent Teams · Adoption |

(The runbook file names keep their original session numbers; the headings inside
use the combined deck's level and slide numbers.)

Where things live: `.claude/` (rules, skills, agents, commands, hooks,
workflows, `settings.json`) · `.mcp.json` + `mcp_servers/design-tokens.ts` ·
`marketplace/a11y-toolkit` (a real local plugin) · `.github/workflows/` ·
`scripts/` (headless + MCP smoke) · `demo/*.patch` (planted red states).

### Growth across the course

| Level | Layer | Status |
| --- | --- | --- |
| 1–3 | `CLAUDE.md` + nested `src/lib/CLAUDE.md`, always-on + path-scoped rules, first skill, first agent | ✅ |
| 4 | Compounding only (`/codify`, dated rules) — the BMAD run itself lives in `_bmad-output/` and is not part of this layer | ✅ |
| 5 | `.mcp.json` (3 servers, one custom in TS), 4 skills, 4 commands, local marketplace + plugin | ✅ |
| 6 | `CONTRACT.md`, `settings.json` permissions, 8 hook scripts on 14 lifecycle events + fixtures, CI + security review | ✅ |
| 7–8 | `spine-sweep` workflow, `loop.md`, headless scripts, Claude Code Action, 5 agents for teams | ✅ |
