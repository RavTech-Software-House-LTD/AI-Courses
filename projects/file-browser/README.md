# File Browser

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
