---
name: 'File Browser'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'ports-and-adapters over a framework-free core, with a presentational React shell and a single reducer store'
scope: 'The whole File Browser POC: browser-only folder picking, tree rendering, file metadata detail, and image EXIF deep-detail. No backend, no persistence.'
status: final
created: '2026-09-02'
updated: '2026-09-05'
binds:
  - FR-1
  - FR-2
  - FR-3
  - FR-4
sources:
  - _bmad-output/planning-artifacts/prds/prd-file-browser-2026-08-20/prd.md
  - _bmad-output/planning-artifacts/ux-designs/ux-file-browser-2026-08-20/DESIGN.md
  - _bmad-output/planning-artifacts/ux-designs/ux-file-browser-2026-08-20/EXPERIENCE.md
  - _bmad-output/planning-artifacts/briefs/brief-file-browser-2026-08-20/brief.md
companions:
  - explainer.html
---

# Architecture Spine — File Browser

## Design Paradigm

**Ports and adapters around a framework-free core, rendered by a presentational React shell driven from a single reducer store.**

The one real variability in this app is *how the browser hands over a folder* — File System Access API or the `webkitdirectory` fallback. That variability is isolated behind one port (`FolderSource`) with two adapters, so nothing downstream knows which path ran. Everything that is logic rather than markup — traversal, classification, formatting, EXIF parsing — lives in a core that imports nothing from React. React is the delivery mechanism, not the architecture.

| Layer | Directory | May import from |
| --- | --- | --- |
| Core (domain + logic) | `src/lib/` | other `src/lib/` modules, third-party libs |
| Adapters (port impls) | `src/lib/sources/` | `src/lib/` (siblings + parent) |
| Shell (state) | `src/state/` | `src/lib/` |
| UI (presentational) | `src/components/` | `src/state/` (types + props), `src/lib/` |

Dependency direction — an edge means *may import*; the absence of an edge is the rule:

```mermaid
graph TD
    UI["src/components/<br/>presentational React"]
    ST["src/state/<br/>appReducer — the single store"]
    APP["App.tsx<br/>owns store + resolution effect"]
    LIB["src/lib/<br/>framework-free core"]
    AD["src/lib/sources/<br/>FolderSource adapters"]
    EX["exifreader"]
    BR["Browser APIs<br/>FSA · webkitdirectory"]

    APP --> UI
    APP --> ST
    APP --> AD
    UI --> ST
    UI --> LIB
    ST --> LIB
    AD --> LIB
    AD --> BR
    LIB --> EX
```

`src/lib/` never imports React, `src/state/`, or `src/components/` — there is no upward edge in the graph above, and adding one is the single most damaging thing a story can do to this codebase.

## Invariants & Rules

### AD-1 — Vite + React + TypeScript, from the official starter [ADOPTED]

- **Binds:** all
- **Prevents:** hand-rolled DOM manipulation coexisting with component code, and a bespoke build setup nobody can reproduce.
- **Rule:** Scaffold with the official Vite `react-ts` template and keep the versions it ships (see Stack). All UI is React function components in `.tsx`; no direct `document.createElement` / `innerHTML` construction of app UI. TypeScript `strict` stays on.

### AD-2 — One `FolderSource` port, two adapters, one capability check

- **Binds:** FR-1, FR-2, and every consumer of folder data
- **Prevents:** tree and detail components special-casing which picker path was used, so the fallback silently rots because only the primary path is ever exercised.
- **Rule:** Both the File System Access API path and the `webkitdirectory` path implement a single `FolderSource` interface returning the same `TreeNode` tree (AD-18) with the same content (AD-22). No code outside `src/lib/sources/` may reference `showDirectoryPicker`, `FileSystemDirectoryHandle`, `FileSystemFileHandle`, or `webkitRelativePath`. Which adapter is active is observable in exactly one place: `usingFallback`, which drives the badge.
  **Capability detection is a try/catch, not a `typeof` check.** `showDirectoryPicker` exists on `window` but rejects with `SecurityError` on an opaque origin (notably a `file://` open of the built bundle). `pickFolder.ts` treats a `SecurityError` — as distinct from the user's `AbortError` cancel — as "FSA unavailable here", falls back to `webkitdirectory`, and sets `usingFallback`. Only these two acquisition paths exist: **no drag-and-drop folder handler** (`DataTransferItem.webkitGetAsEntry` is banned outright), which would be a third path defeating this AD's premise.

### AD-3 — `FolderSource` owns byte access

- **Binds:** FR-4, both adapters, the deep-detail modules
- **Prevents:** the deep-detail code branching on picker path — FSA yields a `FileSystemFileHandle` needing an async `.getFile()`, the fallback yields a `File` directly — which is the exact divergence AD-2 exists to stop.
- **Rule:** The port exposes `getFile(node: TreeNode): Promise<File | undefined>` (AD-17). Every **byte**-reading call site obtains its `File` through that method and never reaches into a node's underlying handle. Metadata-only reads during enumeration are the adapters' own business and are governed by AD-14, not by this AD.

### AD-4 — A node's identity is its path relative to the picked root

- **Binds:** tree, selection, expansion, focus, detail pane, both adapters
- **Prevents:** the tree keying rows on array index or bare filename while selection and the detail pane key on something else — which breaks the moment two folders contain a file with the same name.
- **Rule:** Every `TreeNode` carries `path: string`, a POSIX-style (`/`-separated) path relative to the picked root, with no leading slash — e.g. `photos/trip/img.jpg`. It is the React key, the selection id, the focus id, and the member of the expansion set. The root node's path is `""`.

### AD-5 — Enumeration is eager and complete at pick time

- **Binds:** FR-1, FR-2, both adapters, expansion state
- **Prevents:** FSA enumerating lazily on expand while the fallback is inherently eager — two expand code paths, two loading stories, and a "full hierarchy renders immediately" promise that only holds on one browser.
- **Rule:** A pick walks the entire folder once and returns a fully materialized `TreeNode` tree with complete `FileMeta` (AD-14). Expand/collapse is pure view state over that tree and never triggers a read. Async work is confined to the pick itself and to `getFile`.

### AD-6 — One store at the root; components are presentational; actions carry facts

- **Binds:** all
- **Prevents:** the tree keeping local expansion state while the toolbar and detail pane read a different copy, so re-picking a folder clears one and not the others.
- **Rule:** All cross-component state — `folderSource`, `rootNode`, `expandedPaths`, `selectedPath`, `focusedPath`, `deepDetail`, `pickerStatus`, `pickToken`, `usingFallback` — lives in one `useReducer` store at the App root and changes only by dispatching a named action. No component below the root holds `useState` for anything another component can observe. Purely local, unobservable UI state (e.g. scroll position, `:focus-within` styling) is exempt; `deepDetail` is **not** exempt (AD-13).
  **Actions carry resolved facts, never directives.** The reducer reads `rootNode` only to validate a path, never to compute one. Keyboard navigation is computed in `SidebarTree` from the flattened visible-row list it already renders, and dispatches `FOCUS_SET { path }` / `NODE_TOGGLED { path }` / `FILE_SELECTED { path }` — there is no `FOCUS_MOVED` and no action names a direction.
  **Re-pick fully resets.** `FOLDER_PICKED` replaces `rootNode` and resets `expandedPaths`, `selectedPath`, `focusedPath`, and `deepDetail` in one atomic reduction — a surviving `selectedPath` would silently rebind to a same-named file in the new folder, which is worse than a stale empty pane. `FILE_SELECTED` on the already-selected path is a no-op (no toggle-off, no deselect-to-empty).

### AD-7 — Deep detail is a three-member discriminated union and never throws

- **Binds:** FR-4, detail pane, all deep-detail modules
- **Prevents:** one builder treating a parse failure as "EXIF absent" (silently omit, per `EXPERIENCE.md`) and another surfacing it as an error, from the same return value.
- **Rule:** Deep-detail extraction resolves to
  ```ts
  type DeepDetail =
    | { status: 'not-applicable' }
    | { status: 'ok'; dimensions?: { width: number; height: number }; exif: Record<string, string> }
    | { status: 'unreadable' }
  ```
  and rejects for nothing the app can foresee. **An image with no allowlisted EXIF tags is `status: 'ok'` with an empty `exif` map — not `'unreadable'`.** The EXIF block renders only for `'ok'` with a non-empty map; `'unreadable'` renders the same as `'not-applicable'` (nothing), per `EXPERIENCE.md`'s graceful-degradation rule. "In flight" is **not** a union member — it is `deepDetail === undefined` (AD-13). A `'unreadable'` result is silent to the user but must `console.warn` once with the node path, so a demo failure is diagnosable; this is the one sanctioned console call and it happens in the resolution effect, never in a render path.

### AD-8 — Deep detail dispatches through a capability registry

- **Binds:** FR-4, detail pane
- **Prevents:** PRD §6.2's deferred types (PDF page count, hashes) being bolted on later as a second parallel branch with its own loading and error semantics.
- **Rule:** The registry resolves the handler that applies to a node, rather than the render site branching on file type. The image handler (dimensions + EXIF) is v1's only entry. Every handler returns the AD-7 union.

### AD-9 — EXIF and dimensions parse on the main thread, in one pass [ADOPTED]

- **Binds:** FR-4
- **Prevents:** a second, worker-based parsing path being added later alongside the direct one, with divergent loading and error semantics.
- **Rule:** Parsing runs on the main thread via `exifreader`; no Web Worker, no `OffscreenCanvas`, no `postMessage` plumbing, and no `createImageBitmap` / `new Image()` second read (AD-21). Revisit only if a real demo file makes the UI visibly stall.

### AD-10 — The tree is a WAI-ARIA Treeview, not divs with click handlers

- **Binds:** FR-2, FR-3, the tree component
- **Prevents:** the keyboard path in `EXPERIENCE.md`'s Accessibility Floor being quietly dropped because rows "work" with a mouse.
- **Rule:** `role="tree"` on the container, `role="treeitem"` per row, `aria-expanded` on folder rows, `aria-selected` on the selected file row, `aria-level` for depth. The tree is a single tab stop with roving `tabindex` driven by `focusedPath` (AD-19); `↑ ↓ → ←` and `Enter`/`Space` behave per `EXPERIENCE.md` § Interaction Primitives, with `Enter`/`Space` on a **folder** row toggling expansion exactly as a click does. The focus outline is never suppressed. Each row's type icon carries an accessible name — `"Folder"`, `"File"`, `"Image file"` — because `DESIGN.md` conveys the distinction by color and shape alone. **When the picked folder has zero entries, no `role="tree"` element is rendered at all**: the sidebar shows the empty-state copy instead, so there is never a focusable tree container with no focusable row inside it.

### AD-11 — Design tokens are transcribed once, in one scheme

- **Binds:** every styled component
- **Prevents:** two builders each eyeballing "Finder gray" and shipping different values for the same surface.
- **Rule:** `DESIGN.md`'s `colors`, `typography`, `spacing`, and `rounded` blocks are transcribed **in full, in one pass, as the first styling task**, into `:root` custom properties in `styles/tokens.css`, and consumed only as `var(--token)`. A token's name is its `DESIGN.md` path with the block name kept as prefix and dots as hyphens: `{colors.surface-app}` → `--colors-surface-app`, `{spacing.5}` → `--spacing-5`, `{rounded.md}` → `--rounded-md`. An alias in `DESIGN.md` becomes a `var()` reference, never a flattened literal. `DESIGN.md`'s `components.*` block is **not** transcribed as tokens — component styles live in `app.css` and reference the four primitive blocks. No story adds, renames, or removes a token. No component hardcodes a hex, a px spacing value, or a font stack, and no `box-shadow` is used anywhere (`DESIGN.md`: flat surfaces, hairline borders only). Where `DESIGN.md` leaves implementer's choice, the spine chooses once: `{components.metadata-row}` renders **label above, value below**, in every section. **Light mode only** — no dark-mode token pairs and no `prefers-color-scheme` block; this is a confirmed decision in `DESIGN.md`, not an omission.

### AD-12 — No backend, no persistence, no writes, no runtime configuration

- **Binds:** all
- **Prevents:** a config layer, a hosting assumption, a telemetry call, or a write capability creeping in and breaking the PRD's "no server of any kind" and "no writing back to disk" non-goals.
- **Rule:** The build output is static files. No `fetch`/`XMLHttpRequest`/`WebSocket` to any origin, no `localStorage`/`sessionStorage`/`IndexedDB`, no `import.meta.env` reads outside Vite's own `DEV`/`PROD` flags, no analytics or error-reporting SDK. File bytes never leave the page. **Read-only access is explicit**: `showDirectoryPicker({ mode: 'read' })`, and `createWritable`, `showSaveFilePicker`, `removeEntry`, and `move` are banned everywhere including inside `src/lib/sources/` — the grader must never see a read-write OS permission prompt.

### AD-13 — Deep detail is store-owned, path-stamped, and never partially applied

- **Binds:** FR-3, FR-4, `state/appReducer.ts`, `DetailPane`, `lib/detail/`
- **Prevents:** two owners of the resolved deep-detail value, and a stale async result rendering against a newer selection — clicking `b.jpg` while `a.jpg` parses would show b's name beside a's camera and GPS.
- **Rule:** Resolved deep detail lives in the store as `deepDetail?: { path: string; detail: DeepDetail }` — never in component `useState`. Resolution is kicked off by an effect in `App.tsx` (the only component holding both `folderSource` and `selectedPath`), never inside `DetailPane`. The result is dispatched as `DEEP_DETAIL_RESOLVED { path, detail }` and **the reducer discards any result whose `path !== state.selectedPath`**. `FILE_SELECTED` clears `deepDetail` in the same reduction that sets `selectedPath`. Rendering is progressive by contract: FILE INFO renders synchronously from the `TreeNode`, and the IMAGE / EXIF sections mount when `deepDetail` arrives. No spinner, no skeleton, no blanked pane — `EXPERIENCE.md`'s "fully replaces its contents" governs *selection*, not *resolution*.

### AD-14 — Every file node carries complete `FileMeta` at pick time

- **Binds:** FR-3, both adapters, `lib/types.ts`, `DetailPane`
- **Prevents:** the two adapters yielding structurally identical but informationally unequal trees — FSA file nodes with no size/type/date while the fallback populates all three — so FR-3 renders name-only on Chrome and correctly on Safari, inverting the exact rot AD-2 exists to prevent.
- **Rule:** `FileMeta = { size: number; type: string | undefined; lastModified: number }` is **required, not optional**, on every file node and is fully populated during the AD-5 walk. The FSA adapter calls `handle.getFile()` once per file during enumeration to read these three fields — metadata access, not byte access, and explicitly permitted. No `FileMeta` field is ever fetched lazily at render time. `File.type === ''` normalizes to `undefined` at the adapter boundary so the absence convention applies uniformly and no builder invents `"unknown"`.

### AD-15 — The `exif` map is an explicit allowlist of camera fields, pre-stringified

- **Binds:** FR-4, `lib/detail/imageDetail.ts`, `ExifBlock`
- **Prevents:** container and file-level tags counting as "EXIF fields" — `exifreader` returns `Bit Depth` / `Interlace` / `Color Components` for any plain PNG — turning the demo's graceful-degradation climax into a panel of PNG chunk trivia instead of silence.
- **Rule:** `exif` is `Record<string, string>` built by an **allowlist**, never by passing `exifreader`'s output through. Call `ExifReader.load(file, { expanded: true })` and consult only the `exif` and `gps` groups; `iptc`, `xmp`, `icc`, `Thumbnail`, and `MakerNote` are never members. The `file` group is excluded from the map but is the mandated source for `dimensions` (AD-21). The v1 allowlist, in render order, is exactly `Make`, `Model`, `DateTimeOriginal`, `GPSLatitude`, `GPSLongitude`. Each value is that tag's `.description` string verbatim; an absent tag is absent from the map (never `''`, never `"unknown"`). `Object.keys(exif).length > 0` is therefore a faithful test of "this image carries camera metadata", making AD-7's render condition well-defined. Adding a field is a one-line change needing no new AD.

### AD-16 — Handlers take a `File`; the registry is a pure lookup

- **Binds:** FR-4, `lib/detail/registry.ts`, `lib/detail/imageDetail.ts`, `App.tsx`
- **Prevents:** two incompatible handler arities at the one seam AD-8 exists to standardize, and `src/lib/detail/` acquiring a dependency on the port that only `src/state/` can inject — which would pull an upward import into the core.
- **Rule:** `type DeepDetailHandler = (file: File) => Promise<DeepDetail>` — one arity, forever; a handler never sees a `TreeNode` and never sees a `FolderSource`. `registry.ts` exports one pure, synchronous `resolveHandler(node: TreeNode): DeepDetailHandler | undefined` that performs no I/O. The single `getFile` call site for deep detail is the AD-13 resolution effect in `App.tsx`, which owns the `FolderSource` and passes the resulting `File` to the handler.

### AD-17 — `getFile` returns a typed result; `'denied'` is pick-time only

- **Binds:** FR-4, both adapters, `lib/detail/`, `state/appReducer.ts`
- **Prevents:** the same failed byte read surfacing as silent nothing in one story and a destructive toolbar message in another, and AD-3's signature contradicting the "nothing in `src/lib/` throws" convention.
- **Rule:** `getFile(node): Promise<File | undefined>` resolves `undefined` for every foreseeable failure (permission lapsed or re-prompt declined, entry moved or deleted since the pick, read aborted) and **never rejects**. On `undefined` the resolution effect dispatches `DEEP_DETAIL_RESOLVED { path, detail: { status: 'unreadable' } }` and the handler is never invoked. A failure to read one file's bytes after a successful pick is **never** `pickerStatus: 'denied'` and never shows destructive color.

### AD-18 — `TreeNode` is a closed discriminated union on `kind`, and the walk never aborts

- **Binds:** FR-2, FR-3, `lib/types.ts`, both adapters, `SidebarTree`, `TreeRow`
- **Prevents:** two structurally different `TreeNode` types in the one file both units must share, and an empty or unreadable folder degrading into a file row with no `aria-expanded`.
- **Rule:** `lib/types.ts` declares exactly:
  ```ts
  export type TreeNode =
    | { kind: 'folder'; path: string; name: string; children: TreeNode[]; unreadable?: true }
    | { kind: 'file';   path: string; name: string; meta: FileMeta }
  ```
  `kind` is the **only** permitted folder/file test — never `children`, never the presence of `meta`, never the extension. `children` is always an array on a folder and `[]` for an empty one; it is structurally absent on a file. A directory that throws during enumeration yields `{ kind: 'folder', children: [], unreadable: true }` and **the walk continues** — a pick never fails because of one unreadable subdirectory; only a denial on the picked root sets `pickerStatus: 'denied'`. An `unreadable` folder renders as a normal collapsed folder row, no error copy. The walk tracks visited directories and does not re-descend, so a symlink cycle terminates.

### AD-19 — `focusedPath` is store state, reset by every action that replaces the tree

- **Binds:** FR-2, FR-3, `SidebarTree`, `TreeRow`, `state/appReducer.ts`
- **Prevents:** the roving `tabindex` pointing at a path that no longer exists after a re-pick, leaving the tree with zero tab stops and no keyboard path at all.
- **Rule:** `focusedPath` is the single source of the roving `tabindex`; exactly one rendered row has `tabIndex={0}` whenever a tree is rendered. `FOLDER_PICKED` sets it to the first visible row of the new tree — never `""`, never a stale path — in the same reduction that resets `rootNode`, `expandedPaths`, `selectedPath`, and `deepDetail`. The one exception is a picked folder with zero entries: no tree is rendered at all (AD-10), so `focusedPath` is `undefined` and the tree contributes no tab stop. A collapse that hides the focused row moves focus to the collapsing ancestor.

### AD-20 — `pickerStatus` is a closed union, and picks are serialized by a monotonic token

- **Binds:** FR-1, FR-2, `state/appReducer.ts`, `Toolbar`, `lib/sources/pickFolder.ts`
- **Prevents:** two incompatible `PickerStatus` unions in the shared reducer file, and a slower earlier walk landing after a newer pick so folder X's tree sits under folder Y's toolbar name.
- **Rule:** `type PickerStatus = 'idle' | 'picking' | 'ready' | 'denied'`, declared once in `state/appReducer.ts`. `'cancelled'` is **not** a member — a cancelled picker (`AbortError`) returns to the prior status and changes nothing else, per `EXPERIENCE.md`. The store holds a monotonically increasing `pickToken`; `PICK_STARTED` increments it and sets `'picking'`, and **`FOLDER_PICKED { token, … }` and `PICKER_FAILED { token }` are ignored unless `token === state.pickToken`**. The tree and its dependent state are replaced atomically on `FOLDER_PICKED`, **never on `PICK_STARTED`** — the previous tree stays visible and interactive while the new walk runs, which is how `EXPERIENCE.md`'s "degrade to leaving the previous tree visible" and "a new pick fully replaces the tree" are both satisfied. The picker button is disabled while `pickerStatus === 'picking'`.

### AD-21 — Dimensions come from `exifreader`'s file tags, encoded, and are optional

- **Binds:** FR-4, `lib/detail/imageDetail.ts`, AD-7
- **Prevents:** two dimension sources disagreeing on EXIF-rotated JPEGs, and a union member that cannot be satisfied for a format `exifreader` does not measure.
- **Rule:** `dimensions` is read from the **same** `ExifReader.load` result as the EXIF map — one parse, one library, no `createImageBitmap`, no `new Image()`, no object URLs (which is also what keeps the Deferred "no thumbnails" decision honest). Values are the **encoded** pixel dimensions; EXIF `Orientation` is not applied and not displayed. `dimensions` is **optional** on the `'ok'` member: when the parse yields no image size, the Width/Height rows are simply not rendered per the absence convention, while the EXIF block still renders if the map is non-empty. `0` is never a legal dimension.

### AD-22 — Adapters produce identical trees: sort, filter, root naming, declared blind spot

- **Binds:** FR-1, FR-2, both adapters, `SidebarTree`, `Toolbar`
- **Prevents:** two adapters satisfying "the same `TreeNode` shape" while producing different row orders, different node counts, and different paths for the same folder.
- **Rule:** Adapters own ordering; **the tree never sorts**. Siblings are ordered folders before files, then by `name.localeCompare(other, undefined, { numeric: true, sensitivity: 'base' })`, applied identically by both. Entries whose `name` begins with `.` are **excluded** by both. `rootNode` carries `path: ""` and `name` set to the picked folder's own name — `directoryHandle.name` (FSA) or the first segment of `webkitRelativePath`, which is then stripped from every descendant path so AD-4 holds on both. `rootNode` is **not rendered as a tree row**: its children are the level-1 `treeitem`s (`aria-level="1"`), and its `name` is the toolbar label. The `webkitdirectory` adapter **cannot observe empty subdirectories** — a declared, accepted divergence of the fallback path, not a bug to work around; no feature may depend on empty folders being present.

### AD-23 — One classifier, one image list, consumed by both the tree and the registry

- **Binds:** FR-2, FR-4, `lib/fileKind.ts`, `TreeRow`, `lib/detail/registry.ts`
- **Prevents:** the tree's green image icon promising deep detail the pane will not deliver, because icon choice and handler lookup each decided "is this an image?" separately.
- **Rule:** `lib/fileKind.ts` exports the single predicate `fileKind(node): 'folder' | 'image' | 'file'`. **Both** `TreeRow`'s icon and `resolveHandler`'s dispatch derive from it — neither re-derives from `meta.type` or the extension. The v1 image set is exactly `image/jpeg` and `image/png` by MIME, with `.jpg` / `.jpeg` / `.png` as the extension fallback when `meta.type` is `undefined`. Nothing else is an image in v1 — `.heic`, `.tiff`, `.gif`, `.webp`, `.svg` take the file icon and the accessible name "File". Widening the set is one line in one file and moves the icon and the handler together.

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming — files | Components `PascalCase.tsx` (`TreeRow.tsx`); core modules `camelCase.ts` (`format.ts`); types in `types.ts`. One component per file, named for the file. |
| Naming — types | `TreeNode`, `FileMeta`, `FolderSource`, `DeepDetail`, `DeepDetailHandler`, `PickerStatus`, `AppState`, `AppAction`. Interfaces for ports, `type` aliases for data shapes and unions. No `I`-prefix. |
| Naming — actions | `SCREAMING_SNAKE`, subject-first, past-tense facts: `PICK_STARTED`, `FOLDER_PICKED`, `PICKER_FAILED`, `NODE_TOGGLED`, `FILE_SELECTED`, `FOCUS_SET`, `DEEP_DETAIL_RESOLVED`. |
| Data — paths | Always the AD-4 relative POSIX path. Never absolute, never raw `webkitRelativePath`, never a Windows separator. |
| Data — sizes & dates | Raw `File.size` (bytes) and `File.lastModified` (epoch ms) are what travels in state; humanization (`"1.2 MB"`, localized date/time) happens only in `lib/format.ts`, at render. Never store a pre-formatted string — this governs `size` and `lastModified` only and explicitly does **not** apply to EXIF tag values (AD-15). |
| Data — absence | An absent field is `undefined` and its row is not rendered. Never `null`, never `""`, never `"unknown"`, never an empty placeholder row. A section heading renders only when its group has at least one row. |
| Data — what does not exist | Owner, permissions, and creation date are **unavailable to browsers** — a platform limit, not a scoping choice. No row for them, and `lastModified` is never relabelled "Created". |
| Errors | Nothing in `src/lib/` throws for a foreseeable condition — it returns a typed result (AD-7, AD-17). The one user-visible error is a folder-read permission denied **at pick time**, surfaced as `pickerStatus: 'denied'` and rendered as the single inline destructive-colored message near the picker button. A cancelled picker is not an error and changes no state. |
| Cross-cutting | No logging framework. The only sanctioned console call is AD-7's single `console.warn` on an `'unreadable'` result, in the resolution effect, never in a render path. No i18n layer — copy is inline English, taken verbatim from `EXPERIENCE.md` (§ Voice and Tone and § State Patterns, which is where "This folder is empty." lives). |
| Styling | Plain CSS with custom properties (AD-11). No CSS-in-JS, no Tailwind, no UI component library — `EXPERIENCE.md` states this is a hand-built interface on no design system. |

## Stack

Versions verified against the live npm registry and vite.dev on 2026-09-05.

| Name | Version |
| --- | --- |
| Node.js (toolchain) | ≥ 20.19 required by Vite 8; **use the current Active LTS (24.x)** |
| Vite | 8.2.2 |
| React / React DOM | 19.2.8 |
| TypeScript | `~6.0.2` — the version the `react-ts` template ships |
| @vitejs/plugin-react | 6.1.1 |
| exifreader | 4.44.1 |

Scaffold: `npm create vite@latest file-browser -- --template react-ts` (the `--` separator is still required for npm 7+). Two deliberate deviations from "just take the latest": TypeScript's newest release is 7.0.2, but the template pins `~6.0.2` and that tilde range can never reach 7.x — AD-1 says keep what the template ships, so this spine does, and upgrading is a separate decision nobody needs to make for a POC. The `react-compiler-ts` template also exists and is **not** used; the React Compiler is out of scope here.

## Structural Seed

```mermaid
graph LR
    subgraph Browser["Browser tab — no network, no server, read-only"]
        subgraph App["React app"]
            APP["App.tsx<br/>store + resolution effect"]
            TB["Toolbar<br/>picker · folder name · fallback badge"]
            TREE["SidebarTree<br/>ARIA treeview"]
            DET["DetailPane<br/>FILE INFO · IMAGE · EXIF"]
        end
        subgraph Core["src/lib — framework-free"]
            PORT["FolderSource port"]
            FSA["fsaSource"]
            WKD["webkitSource"]
            KIND["fileKind"]
            REG["registry"]
            IMG["imageDetail<br/>dimensions + EXIF"]
        end
    end
    OS[("Local filesystem<br/>read-only, user-granted")]

    TB -->|dispatch| APP
    TREE -->|dispatch| APP
    APP --> DET
    APP --> PORT
    APP --> REG
    REG --> IMG
    TREE --> KIND
    REG --> KIND
    PORT --> FSA
    PORT --> WKD
    FSA --> OS
    WKD --> OS
```

Selection and resolution — one direction only, everything through the store (AD-13):

```mermaid
sequenceDiagram
    participant U as User
    participant T as SidebarTree
    participant A as App.tsx (store)
    participant P as FolderSource
    participant H as imageDetail
    participant D as DetailPane

    U->>T: click image row
    T->>A: FILE_SELECTED { path }
    A-->>D: selectedPath — FILE INFO renders at once
    A->>P: getFile(node)
    P-->>A: File | undefined
    A->>H: handler(file)
    H-->>A: DeepDetail
    A->>A: DEEP_DETAIL_RESOLVED { path, detail }
    Note over A: discarded if path ≠ selectedPath
    A-->>D: IMAGE + EXIF sections mount
```

Core entity shapes — names and relationships only; the code owns the rest:

```mermaid
erDiagram
    FOLDER_SOURCE ||--|| TREE_NODE : "yields root"
    TREE_NODE ||--o{ TREE_NODE : "children (folders only)"
    TREE_NODE ||--|| FILE_META : "file nodes always carry"
    APP_STATE ||--|| TREE_NODE : "holds rootNode"
    APP_STATE ||--o| DEEP_DETAIL : "holds path-stamped result"
```

Source tree:

```text
file-browser/
  index.html
  vite.config.ts
  tsconfig.json
  src/
    main.tsx              # mount only
    App.tsx               # store (AD-6) + deep-detail resolution effect (AD-13)
    styles/
      tokens.css          # DESIGN.md tokens as :root custom properties (AD-11)
      app.css             # layout + component styles, var(--token) only
    state/
      appReducer.ts       # AppState, AppAction, PickerStatus, the reducer
    lib/
      types.ts            # TreeNode (AD-18), FileMeta, DeepDetail
      format.ts           # bytes → "1.2 MB", epoch ms → localized date
      fileKind.ts         # the single classifier (AD-23)
      sources/
        FolderSource.ts   # the port (AD-2, AD-3, AD-17)
        fsaSource.ts      # File System Access API adapter
        webkitSource.ts   # <input webkitdirectory> adapter
        pickFolder.ts     # capability detection incl. SecurityError (AD-2)
      detail/
        registry.ts       # pure handler lookup (AD-16)
        imageDetail.ts    # exifreader: dimensions + allowlisted EXIF (AD-15, AD-21)
    components/
      Toolbar.tsx
      FallbackBadge.tsx
      SidebarTree.tsx     # role="tree" (AD-10)
      TreeRow.tsx         # role="treeitem"
      DetailPane.tsx
      MetadataRow.tsx
      SectionHeading.tsx
      ExifBlock.tsx
      EmptyState.tsx
```

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| FR-1 Select a local folder | `lib/sources/`, `Toolbar`, `FallbackBadge` | AD-2, AD-3, AD-5, AD-12, AD-20, AD-22 |
| FR-2 Browse folder structure as a tree | `SidebarTree`, `TreeRow`, `state/appReducer` | AD-4, AD-5, AD-6, AD-10, AD-18, AD-19, AD-22, AD-23 |
| FR-3 View a file's free metadata | `DetailPane`, `MetadataRow`, `lib/format.ts` | AD-4, AD-6, AD-11, AD-14, conventions (sizes & dates, absence, what does not exist) |
| FR-4 Image dimensions + EXIF | `lib/detail/`, `ExifBlock` | AD-3, AD-7, AD-8, AD-9, AD-13, AD-15, AD-16, AD-17, AD-21, AD-23 |
| Visual identity (`DESIGN.md`) | `styles/tokens.css`, `styles/app.css` | AD-11 |
| Behavior & a11y floor (`EXPERIENCE.md`) | `SidebarTree`, `TreeRow`, `EmptyState` | AD-10, AD-19, conventions (errors, cross-cutting) |
| Operational envelope | `vite.config.ts`, build output | AD-12 |

## Deferred

- **Additional deep-detail types** (PDF page count, file hashes) — PRD §6.2 defers them and SM-C1 actively counter-incentivizes them. AD-8's registry and AD-16's fixed handler arity make each one purely additive.
- **Widening the image set** beyond JPEG/PNG (`.heic`, `.tiff`, `.gif`, `.webp`) — AD-23 makes it a one-line change; `exifreader` does not report image size for HEIC/AVIF/TIFF, so any widening must re-check AD-21's optional `dimensions` against the new format.
- **Virtualization, pagination, depth limits** — PRD §4.2 sets no performance target. Revisit only if a demo folder makes the initial render visibly stall.
- **A test suite and its framework** — no rubric requirement is known (open item 1). SM-1's live demo path is the acceptance evidence, and SM-2's "a small set of test images with and without EXIF data, not just one cherry-picked file" is a fixture-selection expectation on that demo rather than an automated suite. AD-2's port makes the core testable later without restructuring.
- **Dark mode and responsive breakpoints** — `DESIGN.md` and `EXPERIENCE.md` both state light-mode-only and a single fixed desktop layout as confirmed decisions, not omissions.
- **Hosting, CI/CD, environments, error reporting** — AD-12 fixes the envelope as "static bundle, one environment". Where the built files sit is demo-day logistics with no architectural consequence, with one caveat AD-2 already handles: opening the bundle from `file://` disables the FSA path.
- **Upgrading TypeScript to 7.x** — the template's pin is deliberate (see Stack); revisit only outside this POC.
- **EXIF `Orientation` handling and image thumbnails** — AD-21 fixes encoded dimensions and no second image read; thumbnails would introduce object-URL lifecycle management the spine deliberately avoids, and FR-4 asks for dimensions and EXIF, not a preview.
- **Story-level detail** — exact prop signatures, component internals, and CSS values are owned by the code and by `DESIGN.md`; this spine fixes only what two independently built units could otherwise choose incompatibly.

## Open Items

Carried from the PRD; none block implementation.

1. The actual assignment rubric, required writeup/presentation format, and deadline (PRD §8 Q1).
2. Whether image dimensions + EXIF is confirmed as the deep-detail showcase (PRD §8 Q2, and §4.4's "confirm before implementation"). The spine commits to it — `exifreader` is pinned and AD-15/AD-21 are built on it — so a change here is a real, if contained, rework: AD-8's registry keeps it to one handler module.
3. Whether a hard Safari/Firefox requirement makes the `webkitdirectory` path mandatory to test before the demo (PRD §8 Q3). `showDirectoryPicker` remains Chromium-only, so the fallback is load-bearing regardless; this is a test-plan question, not an architecture one.
4. Whether a second deep-detail type is worth adding if time permits (PRD §8 Q4). AD-8 and AD-16 make it additive.
