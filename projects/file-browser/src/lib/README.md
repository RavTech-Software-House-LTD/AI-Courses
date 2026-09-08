# `src/lib/` — framework-free core

Everything in this directory is plain TypeScript: domain types, traversal,
classification, formatting, EXIF parsing, and the folder-source adapters under
`sources/`.

## Dependency-direction rule

**No file under `src/lib/` may import React, `src/state/`, or `src/components/`.**

Imports are allowed in one direction only:

| Layer | Directory | May import from |
| --- | --- | --- |
| Core | `src/lib/` | other `src/lib/` modules, third-party packages |
| Adapters | `src/lib/sources/` | `src/lib/` siblings and parent |
| Store | `src/state/` | `src/lib/` |
| UI | `src/components/` | `src/state/`, `src/lib/` |

An upward import from the core is the single most damaging change that can be
made here: it makes the core untestable without a renderer and couples logic to
the delivery mechanism. React is the delivery mechanism, not the architecture.

## Import-specifier convention

**Relative imports inside `src/lib/sources/` carry the `.ts` extension**
(`./entryOrder.ts`, `../types.ts`); everywhere else in `src/` they stay
extensionless. `tsconfig.app.json` sets `allowImportingTsExtensions` with
`noEmit`, so both forms type-check and both build.

The reason is confined to `sources/`: the folder-source adapters are the one
part of the core whose behaviour cannot be exercised through the app — the
File System Access picker needs a user gesture and a native OS dialog no driver
can operate. Their walks are instead driven directly by
`node --experimental-strip-types`, and Node's ESM resolver will not resolve an
extensionless specifier, so a value import without the extension makes that
evidence impossible to produce. Type-only imports are erased before Node sees
them, but they carry the extension too so a single file does not mix styles.

New modules under `sources/` follow this; new modules elsewhere under `src/`
follow the extensionless style of `lib/fileKind.ts` and `state/appReducer.ts`.
