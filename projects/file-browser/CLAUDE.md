# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A browser-only file explorer (React + TypeScript + Vite). Pick a local folder,
browse it as a Finder-style tree, and view file metadata plus image
dimensions/EXIF in a detail pane. No server, no network requests, no
persistence, no writes — everything happens client-side and read-only.

## Commands

```bash
npm install     # install dependencies
npm run dev     # start the dev server
npm run build   # type-check (tsc -b) and build to dist/
npm run lint    # run oxlint (default mode; exits 0 even with warnings)
npm run preview # serve the built output
```

`npx oxlint --deny-warnings` is the form that actually gates on warnings.

Node.js `^20.19.0 || >=22.12.0` is required (the range Vite 8 supports).

### The one regression test

There is no test framework. The single committed regression check runs on
raw Node:

```bash
node --experimental-strip-types checks/adapter-parity.ts
```

It asserts the two folder-source adapters (File System Access vs.
`webkitdirectory` fallback) build identical trees from the same folder, plus
AD-22's sort/dot-file rules, an unreadable-subdirectory case, and a symlink
cycle. It lives outside `src/` (and outside `tsconfig`'s `include` and
oxlint's scope) because it drives the walk directly with a synthetic
directory handle/`File[]` — the real `showDirectoryPicker` flow needs a user
gesture and a native OS dialog no driver can operate, so that part is
untestable here by design. See the file's header comment for exact coverage.

## Architecture

Ports-and-adapters around a framework-free core, rendered by a presentational
React shell driven from one reducer store. The full rationale lives in
`_bmad-output/planning-artifacts/architecture/architecture-file-browser-2026-09-02/ARCHITECTURE-SPINE.md`
(23 numbered architecture decisions, "AD-1".."AD-23", cited throughout the
code in comments — grep for `AD-<n>` when a comment references a rule you
need the reasoning for). The essentials:

**Dependency direction is one-way and enforced by convention, not tooling:**

| Layer | Directory | May import from |
| --- | --- | --- |
| Core | `src/lib/` | other `src/lib/` modules, third-party packages |
| Adapters | `src/lib/sources/` | `src/lib/` siblings and parent |
| Store | `src/state/` | `src/lib/` |
| UI | `src/components/` | `src/state/`, `src/lib/` |

`src/lib/` never imports React, `src/state/`, or `src/components/`. This is
the single rule most worth protecting — see `src/lib/README.md`.

**Folder acquisition is behind one port, two adapters** (`FolderSource` in
`src/lib/sources/FolderSource.ts`): `fsaSource.ts` (File System Access API)
and `webkitSource.ts` (`<input webkitdirectory>` fallback), selected by
`pickFolder.ts` via a try/catch capability check (a `SecurityError` from
`showDirectoryPicker` — e.g. opening the built bundle over `file://` — falls
back; `AbortError` is just a user cancel). No code outside
`src/lib/sources/` references `showDirectoryPicker`,
`FileSystemDirectoryHandle`/`FileSystemFileHandle`, or `webkitRelativePath`.
Both adapters produce byte-identical `TreeNode` trees (same sort, same
dot-file exclusion, same root naming) — verified by `checks/adapter-parity.ts`.
The one declared divergence: `webkitdirectory` cannot observe empty
subdirectories.

**Enumeration is eager and complete at pick time** — a pick walks the whole
folder once (including per-file metadata) into a fully materialized
`TreeNode` tree; expand/collapse is pure view state and never triggers a
read. Byte access (`getFile`) is separate and lazy, only for deep detail.

**One `useReducer` store at the app root** (`src/state/appReducer.ts`, owned
by `App.tsx`). No component below the root holds `useState` for anything
another component can observe. Actions are past-tense facts
(`FOLDER_PICKED`, `FILE_SELECTED`, `NODE_TOGGLED`, ...), never directives —
the reducer never computes a path, it only validates one. A re-pick
atomically resets tree, selection, expansion, focus, and deep detail.

**Deep detail (image dimensions + EXIF) is store-owned, path-stamped, and
resolved by an effect in `App.tsx`** — never inside `DetailPane`, which is
purely presentational. The resolution effect derives its node from
`[folderSource, rootNode, selectedPath]`, calls `resolveHandler` (a pure
lookup in `src/lib/detail/registry.ts`) before ever reading bytes, then
`source.getFile(node)`. A `DEEP_DETAIL_RESOLVED` whose path no longer matches
`selectedPath` is discarded by the reducer — this is what stops a slow parse
for file A from rendering under file B's row after a fast re-selection. The
image preview pane follows the same path-stamping pattern but additionally
needs a `cancelled` flag in the effect's closure, because a discarded action
still leaves an allocated, unrevoked `URL.createObjectURL` blob that only the
effect's cleanup function can revoke.

**Domain types are a closed discriminated union** (`src/lib/types.ts`):
`TreeNode` is `{ kind: 'folder' | 'file', ... }` — `kind` is the *only*
permitted folder/file test, never `children`, never `meta`, never the
extension. `DeepDetail` is a 3-member union (`not-applicable` / `ok` /
`unreadable`) that never throws; "in flight" is not a member, it's
`deepDetail === undefined`. Absence is always `undefined`, never `null`,
`""`, or `"unknown"`.

**Styling** is plain CSS with custom properties, no CSS-in-JS/Tailwind/UI
library. `DESIGN.md`'s design tokens are transcribed once into
`src/styles/tokens.css` as `--colors-*`/`--spacing-*`/`--rounded-*` etc.;
component styles in `src/styles/*.css` consume only `var(--token)`. Light
mode only — no dark-mode tokens, by design decision.

**No backend, no persistence, no writes.** No `fetch`/`XMLHttpRequest`,
no `localStorage`/`IndexedDB`, no analytics. `showDirectoryPicker` is opened
with `{ mode: 'read' }`; write-capable APIs (`createWritable`,
`showSaveFilePicker`, `removeEntry`, `move`) are banned everywhere.

### Layout

```
index.html
checks/           the walk's regression check (outside tsconfig's include)
src/
  main.tsx        mount only
  App.tsx         app shell: store + deep-detail resolution effect
  styles/         tokens.css (design tokens) + per-feature CSS, var(--token) only
  state/          the single application store (appReducer.ts)
  lib/            framework-free core, plus sources/ (adapters) and detail/ (EXIF)
  components/     presentational React components
```

### Import-specifier convention

Relative imports inside `src/lib/sources/` keep the `.ts` extension
(`./entryOrder.ts`) because that's the one part of the core driven directly
by `node --experimental-strip-types` in `checks/`, and Node's ESM resolver
won't resolve an extensionless specifier. Everywhere else under `src/`,
imports stay extensionless. See `src/lib/README.md` for the full rationale.

### Adding a new deep-detail type or widening the image set

Both are designed to be additive, not architectural changes:
- New file-type handlers register in `src/lib/detail/registry.ts`
  (`resolveHandler`) and conform to `DeepDetailHandler = (file: File) =>
  Promise<DeepDetail>` — one arity, never a `TreeNode` or `FolderSource`.
- The image set (currently JPEG/PNG) is defined once in `src/lib/fileKind.ts`
  and consumed by both the tree's icon and the registry's dispatch — never
  re-derive "is this an image?" elsewhere.
