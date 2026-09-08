# Epic 1 Context: Pick a folder and browse it

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

A user opens the app, chooses a folder from their own machine, and explores its full structure as a Finder-style tree — expanding and collapsing by mouse or keyboard — on any modern browser, with nothing leaving their machine. The epic ends in a standalone, demoable folder browser. Its first two stories lay the shared foundation (scaffold, layout, tokens, types, classifier, store) that every later story in both epics builds on.

## Stories

- Story 1.1: Project scaffold, app shell, and design tokens
- Story 1.2: Shared types, file classification, and the single application store
- Story 1.3: Read a folder through the File System Access API
- Story 1.4: Read a folder on browsers without the File System Access API
- Story 1.5: Choose a folder from the toolbar
- Story 1.6: Browse the folder as an expandable tree
- Story 1.7: Navigate the tree entirely by keyboard

## Requirements & Constraints

- Pick a local folder and browse its full nested structure as a tree — unlimited depth, no pagination, no performance target.
- Privacy is absolute: no runtime network request, no server, no upload, no persistence — a reload returns the app to cold open.
- Strictly read-only — the demo audience must never see a write permission prompt.
- Browsers without the File System Access API reach the same end state via the `webkitdirectory` fallback, with no feature loss visible to a viewer.
- Accessibility floor: everything keyboard-operable with a focus indicator that is never suppressed; the tree follows the WAI-ARIA Treeview pattern; anything distinguished by icon color also carries an accessible name.
- Nothing breaks the demo: a missing, unreadable, or unenumerable entry degrades silently — no unhandled rejection, no console error.
- No second source of truth for state, styling tokens, file classification, or folder acquisition.
- Acceptance evidence is the live demo path — no test framework is mandated.

## Technical Decisions

Where a story's acceptance criteria and the architecture spine appear to disagree, the spine wins — raise it rather than diverging.

**Stack (no code exists yet).** Scaffold via `npm create vite@latest file-browser -- --template react-ts`. Pin Vite `8.2.2`, React/React DOM `19.2.8`, `@vitejs/plugin-react` `6.1.1`, `exifreader` `4.44.1`. TypeScript stays at the template's `~6.0.2`, deliberately **not** 7.x. Node: Active LTS 24.x (Vite 8 needs ≥20.19). `strict` on. No HTTP client, router, state library, CSS framework, or UI component library — styling is plain CSS with custom properties.

**Layering.** `src/lib/` is a framework-free core, `src/lib/sources/` the adapters, `src/state/` the store, `src/components/` presentational. `src/lib/` never imports React, `src/state/`, or `src/components/` — an upward import is the most damaging thing a story can do here.

**Ports and adapters.** One `FolderSource` interface, two implementations (File System Access API and `webkitdirectory`), returning identical trees. Nothing outside `src/lib/sources/` references `showDirectoryPicker`, `FileSystemDirectoryHandle`, `FileSystemFileHandle`, or `webkitRelativePath`; which adapter ran is observable only through `usingFallback`. Drag-and-drop acquisition is banned as a forbidden third path. Capability detection is **try/catch, not `typeof`** — `showDirectoryPicker` exists on `window` but throws `SecurityError` on an opaque origin such as a `file://` open of the built bundle, which routes to the fallback; the user's `AbortError` cancel does not.

**Identity.** Every node carries a POSIX path relative to the picked root, no leading slash (root is `""`). It is the React key, selection id, focus id, and expansion-set member — never an index or bare filename.

**Shared types, authored once before consumers.** `TreeNode` is a closed union discriminated on `kind` (folder: `children`, `[]` when empty, optional `unreadable?: true`; file: `meta`); `kind` is the only permitted folder/file test. `FileMeta` is `{ size, type, lastModified }` — all three required, populated during the walk, never fetched lazily; `File.type === ''` normalizes to `undefined` at the adapter boundary. `DeepDetail` and `DeepDetailHandler` are authored here too, though nothing in this epic consumes them. An absent field is `undefined`, never `null`, `""`, or `"unknown"`.

**Enumeration is eager and complete.** One walk at pick time yields a fully materialized tree; expand/collapse is pure view state and never triggers a read. A directory that fails to enumerate yields an empty folder marked unreadable and the walk continues; visited directories are tracked so symlink cycles terminate. Byte access is only ever through `getFile`, which resolves `undefined` on any foreseeable failure and never rejects.

**Adapter parity.** Adapters own ordering; the tree never sorts. Siblings order folders before files, then by `name.localeCompare(other, undefined, { numeric: true, sensitivity: 'base' })`. Dot-prefixed entries are excluded by both. The root's name is the picked folder's own name, stripped from every descendant path. Accepted divergence: the fallback cannot observe empty subdirectories, so no feature may depend on them.

**One store, one classifier.** All cross-component state lives in a single root `useReducer` holding exactly `folderSource`, `rootNode`, `expandedPaths`, `selectedPath`, `focusedPath`, `deepDetail`, `pickerStatus`, `pickToken`, `usingFallback`. `PickerStatus` is `'idle' | 'picking' | 'ready' | 'denied'` — no `'cancelled'`. Actions are past-tense facts that never name a direction: `PICK_STARTED`, `FOLDER_PICKED`, `PICKER_FAILED`, `NODE_TOGGLED`, `FILE_SELECTED`, `FOCUS_SET`, `DEEP_DETAIL_RESOLVED`; keyboard movement is computed in the tree component and dispatched as a resolved path. `fileKind(node)` is the single classifier — v1 images are exactly `image/jpeg` and `image/png` by MIME with `.jpg`/`.jpeg`/`.png` as extension fallback, and both the tree icon and the later deep-detail dispatch derive from it.

**Picks are serialized.** `PICK_STARTED` increments a monotonic token and leaves tree, selection, expansion, and focus untouched, so the previous folder stays interactive during a new walk. `FOLDER_PICKED`/`PICKER_FAILED` are ignored unless their token matches. `FOLDER_PICKED` replaces the tree and resets expansion, selection, focus, and deep detail in one reduction, setting focus to the first visible row — never a stale path.

**Envelope.** No `fetch`/`XMLHttpRequest`/`WebSocket`, no `localStorage`/`sessionStorage`/`IndexedDB`, no `import.meta.env` outside Vite's `DEV`/`PROD`, no analytics, error SDK, or logging framework. The picker is invoked read-only; `createWritable`, `showSaveFilePicker`, `removeEntry`, and `move` appear nowhere, adapters included.

## UX & Interaction Patterns

**Tokens first.** The design contract's `colors`, `typography`, `spacing`, and `rounded` blocks are transcribed in full, in one pass, as the first styling task, into `:root` custom properties named `--{block}-{key}`, consumed only as `var(--token)`. An alias becomes a `var()` reference, never a flattened literal. `components.*` is **not** transcribed — component styles live in the app stylesheet and reference the four primitive blocks. No story adds, renames, or removes a token, and no component hardcodes a hex, dimension, or font stack.

**Layout.** A full-width toolbar above a two-pane split: fixed-width sidebar on the sidebar tint, fluid detail pane on white, one hairline between. Panes scroll independently. One fixed desktop layout.

**Tree rows.** The root is not a row — its children are the level-1 rows and its name is the toolbar label. Fixed row height, one token indent per depth level, no depth limit. Folder names one weight heavier than files, same size. The disclosure triangle is visible at rest and rotates on expand without changing color, and is never independently clickable — the whole row is the target. Hover, selected, and selected-while-tree-unfocused are three distinct token-driven background states. Icons are tinted folder / file / image, each carrying the accessible name "Folder", "File", or "Image file".

**Treeview contract.** `role="tree"` on the container; `role="treeitem"` plus `aria-level` per row; `aria-expanded` on folders; `aria-selected` on the selected row. The tree is a single tab stop with roving `tabindex` driven solely by focus state — exactly one rendered row has `tabIndex={0}`. Tab order: picker button → tree → detail pane. A collapse that hides the focused row moves focus to the collapsing ancestor. **When the folder has zero entries no `role="tree"` element is rendered at all** — the sidebar shows empty-state copy instead, so there is never a focusable tree container with no focusable row inside it.

**Copy, verbatim.** "Choose a folder to get started." (cold open, both panes) · "This folder is empty." (zero-entry sidebar) · button label "Choose Folder" before a pick, "Choose a Different Folder" after · "Couldn't access that folder — try again." for a pick-time denial, inline near the button and the only use of destructive color in the app. A cancelled picker is never an error and changes no state. Once the fallback engages a status pill — the app's only pill shape — appears in the toolbar and persists for the session, reading as status, never an error.

**Visual bans.** No shadows (the split is tone plus a hairline), no second chromatic accent, no gradients, no dark-mode pairs or `prefers-color-scheme` block, no breakpoints, no hover-only affordances, no drag-and-drop, no emoji or exclamation marks in copy.

## Cross-Story Dependencies

- Stories 1.1 and 1.2 are enabling work with no user-facing outcome; every other story in both epics reads from them and they are built first.
- Story 1.3 declares the `FolderSource` port that Story 1.4 must also satisfy; both adapters must produce identical trees for the same folder.
- Story 1.4 sets the `usingFallback` flag only — the badge that renders from it is built with the toolbar in Story 1.5.
- Story 1.5 depends on both adapters and on the store's picker status and token.
- Story 1.6 consumes Story 1.2's classifier for its icons and must not re-derive image-ness; Story 1.7 extends 1.6's tree over the same visible-row list.
- Epic 2 builds on this epic's tree, selection, and store. Nothing in Epic 1 depends on Epic 2.
