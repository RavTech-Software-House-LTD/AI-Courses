# `src/lib/` — subtree rules

Loaded **only** when Claude reads a file under `src/lib/` (nested memory,
Levels 1–3 "memory hierarchy" layer 4 — on demand). The root `CLAUDE.md` states the rule;
this file carries the reasoning so the root stays short.

## Dependency direction — the one rule most worth protecting

**No file here imports React, `src/state/`, or `src/components/`.** Imports
flow one way only:

| Layer    | Directory          | May import from                         |
| -------- | ------------------ | --------------------------------------- |
| Core     | `src/lib/`         | other `src/lib/` modules, third-party   |
| Adapters | `src/lib/sources/` | `src/lib/` siblings and parent          |
| Store    | `src/state/`       | `src/lib/`                              |
| UI       | `src/components/`  | `src/state/`, `src/lib/`                |

An upward import makes the core untestable without a renderer and couples logic
to the delivery mechanism. React is the delivery mechanism, not the
architecture. `tsc` accepts such an import happily — that is why the
`post-edit-check` hook scans for it.

## Import-specifier convention

Relative imports **inside `src/lib/sources/`** carry the `.ts` extension
(`./entryOrder.ts`, `../types.ts`); everywhere else under `src/` they stay
extensionless. `tsconfig.app.json` sets `allowImportingTsExtensions` + `noEmit`,
so both forms type-check and build.

Why only `sources/`: the adapters are the one part of the core the app cannot
exercise (the picker needs a user gesture and a native dialog). Their walks are
driven directly by `node --experimental-strip-types checks/adapter-parity.ts`,
and Node's ESM resolver will not resolve an extensionless specifier — a value
import without the extension makes that evidence impossible to produce.
Type-only imports are erased before Node sees them but carry the extension too,
so one file never mixes styles.

## Other invariants that live here

- `TreeNode` is a closed discriminated union on `kind` (AD-18); `children` is
  always an array on a folder.
- Absence is `undefined` — `format.ts` returns `undefined` for a value it
  cannot humanize, and the caller simply skips the row.
- `detail/registry.ts` is a pure lookup (AD-8, AD-16): no I/O, no
  `FolderSource`, handlers take a `File`.
- `fileKind.ts` is the single classifier and the single image list (AD-23).
