# CLAUDE.md

> Loaded every turn and re-injected after every `/compact`. Kept short on
> purpose: every line here is paid on every turn, and the first lines carry
> the most weight (primacy) — so the must-never-happen rules lead. The human
> "what" lives in `README.md`; the agent's responsibilities in `CONTRACT.md`;
> the live-demo runbooks in `DEMOS.md` and `LEVEL{5,6,7,8}-WALKTHROUGH.md`.

## 1. Forbidden (must never happen)

- **No upward import from the core.** Nothing under `src/lib/` imports React,
  `src/state/`, or `src/components/`. `tsc` does not catch this — the
  `post-edit-check` hook and `.claude/rules/architecture.md` do.
- **`kind` is the only folder/file test** (AD-18). Never `children`, never
  `meta`, never the extension.
- **No network, no persistence, no writes** (AD-12): no `fetch` /
  `XMLHttpRequest`, no `localStorage` / `IndexedDB`, no `createWritable` /
  `showSaveFilePicker` / `removeEntry` / `move`. `showDirectoryPicker` is always
  `{ mode: 'read' }`.
- **Absence is `undefined`** — never `null`, `""`, or `"unknown"`.
- Never edit `.claude/settings.json` or `.env*` — those are human-managed
  (`CONTRACT.md`). `_bmad-output/**` is written by the BMAD workflows
  (`bmad-*` skills) — change it through one, never by hand.

## 2. Conventions (must do)

- Ports-and-adapters around a framework-free core. One `useReducer` store,
  owned by `App.tsx`; every component below it is presentational. Actions are
  past-tense facts (`FOLDER_PICKED`), never directives.
- Architecture decisions are numbered **AD-1 … AD-23** in
  `_bmad-output/planning-artifacts/architecture/architecture-file-browser-2026-09-02/ARCHITECTURE-SPINE.md`.
  Cite them in comments (`// AD-13`); `/explain-ad 13` summarizes one.
- Styling is plain CSS reading `var(--token)` from `src/styles/tokens.css`
  only; light mode only. Details load on demand from `.claude/rules/styles.md`.
- Inside `src/lib/sources/` relative imports carry the `.ts` extension;
  everywhere else they are extensionless. The reason loads with
  `src/lib/CLAUDE.md` when you read a file there.
- A new deep-detail type is additive: register it in
  `src/lib/detail/registry.ts`; the image set lives once in `src/lib/fileKind.ts`
  (the `add-detail-handler` skill walks through it).
- After touching `src/lib/sources/**` or `checks/**`, run `npm test`.

## 3. Stack & architecture

React 19 · TypeScript 6 · Vite 8 · oxlint · `exifreader`. Node
`^20.19 || >=22.12`. No test framework: `checks/adapter-parity.ts` runs on raw
Node and is the one regression gate for the walk.

```
src/main.tsx · App.tsx (store + resolution effect) · state/appReducer.ts
src/lib/  core · sources/ (two adapters, one port) · detail/ (registry, EXIF)
src/components/ · src/styles/ (tokens.css + per-feature css)
checks/            the walk's regression check (outside tsconfig include)
mcp_servers/       design-tokens MCP server (TypeScript, stdio)
.claude/           rules · skills · agents · commands · hooks · workflows
marketplace/       local plugin marketplace (a11y-toolkit)
```

## 4. Command cheatsheet

```bash
npm run dev          # Vite dev server
npm run check        # typecheck + oxlint --deny-warnings + parity (CI and the Stop hook run this)
npm test             # node --experimental-strip-types checks/adapter-parity.ts
npm run lint:strict  # oxlint --deny-warnings   (plain `npm run lint` exits 0 on warnings)
npm run build        # tsc -b && vite build → dist/
```

## 5. Open questions

- Story 1.7 (keyboard navigation, NFR-4) was cut on 2026-09-06: `focusedPath`
  is in the store but nothing drives it.
- A second deep-detail type (PDF page count, hashes) is deferred (PRD §6.2).
