---
stepsCompleted: ['step-01-validate-prerequisites', 'step-02-design-epics', 'step-03-create-stories', 'step-04-final-validation']
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-file-browser-2026-08-20/prd.md
  - _bmad-output/planning-artifacts/architecture/architecture-file-browser-2026-09-02/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/ux-designs/ux-file-browser-2026-08-20/DESIGN.md
  - _bmad-output/planning-artifacts/ux-designs/ux-file-browser-2026-08-20/EXPERIENCE.md
  - _bmad-output/planning-artifacts/briefs/brief-file-browser-2026-08-20/brief.md
---

# File Browser - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for File Browser, decomposing the requirements from the PRD, the UX design contract (`DESIGN.md` + `EXPERIENCE.md`), and the Architecture Spine into implementable stories.

Every story is bound by the Architecture Spine's ADs. Where a story's acceptance criteria and an AD appear to disagree, **the AD wins** — raise it rather than diverging.

## Requirements Inventory

### Functional Requirements

- **FR-1:** User can select a folder from their local machine via the File System Access API, with an `<input webkitdirectory>` fallback on browsers that don't support it.
- **FR-2:** User can view the selected folder's contents as a file/folder tree in the sidebar and expand or collapse nested folders.
- **FR-3:** User can click a file in the tree and see its name, human-readable size, MIME type, and last-modified date/time in the detail pane.
- **FR-4:** For selected image files (jpg/png at minimum), user can see pixel width/height and, where present, EXIF fields (camera make/model, date taken, GPS) in the detail pane, in addition to FR-3's free metadata.

### NonFunctional Requirements

The PRD has no dedicated NFR section; these are derived from its Non-Goals (§5), Success Metrics (§7), and `EXPERIENCE.md`'s Accessibility Floor. Each is traceable to a source.

- **NFR-1 (Privacy / no-backend):** No network request of any kind occurs at runtime; file bytes never leave the page. No server, no upload, no persistence across sessions. *(PRD §5, §6.2; AD-12)*
- **NFR-2 (Read-only):** The app never writes, edits, moves, or deletes anything on disk, and never requests read-write filesystem permission. *(PRD §5; AD-12)*
- **NFR-3 (Browser reach):** The app functions end-to-end on browsers without the File System Access API via the `webkitdirectory` fallback, with no feature loss visible to a viewer. *(PRD FR-1; AD-2, AD-22)*
- **NFR-4 (Accessibility floor):** Every interactive element is keyboard-operable with a visible focus indicator; the tree implements the WAI-ARIA Treeview pattern; type-by-color distinctions carry accessible names; `{colors.text-secondary}` meets WCAG AA (≥4.5:1) on both surfaces it is used against. *(EXPERIENCE.md § Accessibility Floor; DESIGN.md § Colors; AD-10)*
- **NFR-5 (Demo reliability):** The full demo path completes with no visible error and no unhandled rejection; a missing, unparseable, or unreadable file degrades silently rather than breaking the flow. *(PRD SM-1; AD-7, AD-17, AD-18)*
- **NFR-6 (Consistency under parallel build):** No story introduces a second source of truth for state, styling tokens, file classification, or folder acquisition. *(Architecture Spine, all ADs)*

### Additional Requirements

From the Architecture Spine.

- **Starter template (affects Epic 1, Story 1.1):** Scaffold with `npm create vite@latest file-browser -- --template react-ts`. Keep the versions the template ships — notably **TypeScript `~6.0.2`**, *not* the newer 7.0.2. Pin Vite 8.2.2, React/React-DOM 19.2.8, @vitejs/plugin-react 6.1.1, exifreader 4.44.1. Node: current Active LTS (24.x); Vite 8 requires ≥20.19. *(AD-1, Stack)*
- Directory layout and dependency direction are fixed up front: `src/lib/` (framework-free core), `src/lib/sources/` (adapters), `src/state/` (store), `src/components/` (presentational). `src/lib/` never imports React, `src/state/`, or `src/components/`. *(Design Paradigm, AD-16)*
- All cross-component state lives in one `useReducer` store at the App root with a fixed field list and past-tense fact actions. *(AD-6, AD-13, AD-19, AD-20)*
- Shared type declarations (`TreeNode`, `FileMeta`, `DeepDetail`, `DeepDetailHandler`, `PickerStatus`) are authored once in fixed locations before the code that consumes them. *(AD-7, AD-14, AD-16, AD-18, AD-20)*
- Capability detection must be try/catch, not `typeof` — `showDirectoryPicker` exists but throws `SecurityError` on an opaque origin such as a `file://` open. *(AD-2)*
- Deep-detail extraction is a registry of handlers with one fixed arity, resolved through the store with path-stamped results. *(AD-8, AD-13, AD-16)*
- EXIF fields are an explicit allowlist (`Make`, `Model`, `DateTimeOriginal`, `GPSLatitude`, `GPSLongitude`), read from `ExifReader.load(file, { expanded: true })`; dimensions come from the same parse and are optional. *(AD-15, AD-21)*
- No test framework is mandated; SM-1's live demo path is the acceptance evidence. *(Deferred)*

### UX Design Requirements

From `DESIGN.md` and `EXPERIENCE.md`, read as one contract.

- **UX-DR1:** Transcribe `DESIGN.md`'s `colors`, `typography`, `spacing`, and `rounded` blocks in full, in one pass, into `:root` custom properties in `styles/tokens.css`, named `--{block}-{key}`. `components.*` is not transcribed. *(AD-11)*
- **UX-DR2:** Build the **Toolbar** — full-width, `{spacing.toolbar-height}`, `{colors.surface-toolbar}`, hairline bottom border; holds the picker button, the picked folder's name, and the fallback badge slot.
- **UX-DR3:** Build the **Folder-picker button** with rest / hover / active / focus states per `{components.folder-picker-button}`; label is "Choose Folder" before a pick and "Choose a Different Folder" after; disabled while a pick is in flight.
- **UX-DR4:** Build the **Sidebar tree row** — 28px fixed height, `{spacing.4}` indent per depth level (unbounded), folder rows one weight heavier than file rows, disclosure triangle visible at rest and rotated 90° when expanded (never color-changed), tinted folder / file / image icons.
- **UX-DR5:** Implement the three tree-row background states — hover, selected (blue wash), and selected-but-tree-unfocused (neutral gray wash) — at `{rounded.sm}`.
- **UX-DR6:** Build the **Detail pane** — 24px padding, file name heading, metadata rows grouped under tracked-out caps section headings ("FILE INFO", "IMAGE", "EXIF"), scrolling independently of the sidebar. Metadata rows render label above, value below. *(AD-11)*
- **UX-DR7:** Build the **EXIF block** as a tonal inset panel (`{colors.surface-sidebar}` ground, `{rounded.md}`, hairline border, no shadow), rendered only when at least one allowlisted EXIF field is present.
- **UX-DR8:** Build the **Empty state** component and wire its three occurrences with verbatim copy: "Choose a folder to get started." (cold open, both panes), "Select a file to see its details." (folder picked, no selection), "This folder is empty." (folder picked, zero entries).
- **UX-DR9:** Build the **Browser-fallback badge** — the app's only pill (`{rounded.full}`), shown once the `webkitdirectory` fallback engages and persisting for the session. Reads as status, never as an error.
- **UX-DR10:** Implement the WAI-ARIA Treeview contract: `role="tree"` / `role="treeitem"`, `aria-expanded`, `aria-selected`, `aria-level`, single tab stop with roving `tabindex`, and `↑ ↓ → ← Enter Space` per `EXPERIENCE.md` § Interaction Primitives. *(AD-10, AD-19)*
- **UX-DR11:** Give every tree-row type icon an accessible name — "Folder", "File", "Image file" — since the distinction is otherwise carried by color and shape alone. *(AD-10)*
- **UX-DR12:** Render the single error affordance: an inline `{colors.destructive}` message near the picker button on a pick-time permission denial. This is the only use of destructive color in the app, and a cancelled picker never triggers it.
- **UX-DR13:** Honor the visual bans throughout — no shadows anywhere, no second chromatic accent, no gradients, no dark-mode pairs, no responsive breakpoints, no hover-only affordances, no drag-and-drop, no emoji or exclamation marks in copy.
- **UX-DR14:** Verify `{colors.text-secondary}` contrast against both `{colors.surface-app}` and `{colors.surface-sidebar}` — the latter is load-bearing, since it grounds every EXIF-block row.

### FR Coverage Map

FR-1 (Select a local folder): **Epic 1** — Stories 1.3, 1.4, 1.5 build the port, both adapters, capability detection, and the toolbar pick flow.
FR-2 (Browse folder structure as a tree): **Epic 1** — Stories 1.6, 1.7 render the ARIA treeview with expand/collapse and full keyboard navigation.
FR-3 (View a file's free metadata): **Epic 2** — Story 2.1 builds the detail pane and the FILE INFO group.
FR-4 (Image dimensions and EXIF): **Epic 2** — Story 2.2 adds the deep-detail registry, the resolution effect, the EXIF/dimension parsing, and the IMAGE + EXIF rendering. (File classification itself moved to Story 1.2, where the tree's icons also consume it.)

**Enabling work** (no FR of its own, required by all of them): Stories 1.1 (scaffold, pinned deps, directory skeleton, design tokens, two-pane shell) and 1.2 (shared types, the `fileKind` classifier, and the single store). These exist because the Architecture Spine fixes them as invariants that every later story depends on — building them once, first, is what stops ten stories from each inventing their own.

**NFR coverage:** NFR-1 is enforced by Story 1.1's dependency ban plus its source-level ban on network and storage APIs, and verified in Story 2.3. NFR-2 is enforced by Story 1.3's read-only picker mode and codebase-wide write-API ban, and verified in Story 2.3. NFR-3 is delivered by Story 1.4 and verified in 2.3. NFR-4 is delivered by Stories 1.6, 1.7 and verified in 2.3. NFR-5 is delivered by Stories 1.5, 2.2 and verified in 2.3. NFR-6 is delivered by Stories 1.1, 1.2 and holds across every story by construction.

## Epic List

### Epic 1: Pick a folder and browse it

A user can open the app, choose a folder from their own machine, and explore its full structure as a familiar Finder-style tree — expanding and collapsing folders with mouse or keyboard — on any modern browser, with nothing leaving their machine.

**FRs covered:** FR-1, FR-2
**NFRs covered:** NFR-1, NFR-2, NFR-3, NFR-4, NFR-6
**UX-DRs covered:** UX-DR1, UX-DR2, UX-DR3, UX-DR4, UX-DR5, UX-DR8 (cold-open and empty-folder states), UX-DR9, UX-DR10, UX-DR11, UX-DR12, UX-DR13 (partial — no dark mode, no breakpoints, no drag-and-drop)
**Standalone:** Yes. At the end of this epic the app is a working, demoable folder browser — pick a folder, browse it by mouse or keyboard, see the image icons. It requires nothing from Epic 2. Stories 1.1 and 1.2 deliberately front-load the shell and the `fileKind` classifier so that no Epic 1 story reaches forward into Epic 2 for them.

*Implementation note:* Stories 1.1 and 1.2 are enabling work that the Architecture Spine mandates be settled once, up front — the scaffold with its exact pinned versions, the directory and dependency-direction skeleton, the design tokens, the two-pane shell, the shared type declarations, the one file classifier, and the single store. They carry no user-facing outcome on their own, and they are deliberately not split across epics: every subsequent story in both epics reads from them.

### Epic 2: Inspect what a file actually is

A user can click any file in the tree and see what the browser knows about it — name, size, type, and modification date for every file, and for images, the pixel dimensions plus whatever camera metadata the file carries. This is the epic that proves the project's thesis: the browser read past the free `File` fields into the file's own bytes, client-side, with no server and no upload.

**FRs covered:** FR-3, FR-4
**NFRs covered:** NFR-4, NFR-5
**UX-DRs covered:** UX-DR6, UX-DR7, UX-DR8 (no-selection state), UX-DR13, UX-DR14
**Standalone:** Yes for its own domain. It builds on Epic 1's tree and store — which is a permitted direction — and nothing in Epic 1 requires it.

*Implementation note:* Story 2.3 is the demo-readiness pass. PRD SM-1 makes "the full path completes live with no errors" the project's primary success metric, and SM-2 requires the image path to hold across a set of test images rather than one cherry-picked file. With no automated test suite mandated, that verification is itself the deliverable, so it is a story rather than an assumption.

---

## Epic 1: Pick a folder and browse it

A user can open the app, choose a folder from their own machine, and explore its full structure as a familiar Finder-style tree — expanding and collapsing folders with mouse or keyboard — on any modern browser, with nothing leaving their machine.

### Story 1.1: Project scaffold, app shell, and design tokens

As the student building this,
I want a running Vite + React + TypeScript app with the exact dependency versions, directory skeleton, design tokens, and the two-pane shell,
So that every story after this one builds on the same foundation instead of each inventing its own.

**Acceptance Criteria:**

**Given** an empty project directory
**When** the app is scaffolded with `npm create vite@latest file-browser -- --template react-ts`
**Then** `npm run dev` serves a running app and `npm run build` succeeds with no TypeScript errors
**And** `package.json` pins Vite `8.2.2`, React and React DOM `19.2.8`, `@vitejs/plugin-react` `6.1.1`, and `exifreader` `4.44.1`
**And** TypeScript remains at the template's `~6.0.2` — it is **not** upgraded to 7.x (AD-1, Stack)
**And** `tsconfig.json` has `strict` enabled

**Given** the architecture's dependency-direction rule (AD-16, Design Paradigm)
**When** the directory skeleton is created
**Then** `src/lib/`, `src/lib/sources/`, `src/lib/detail/`, `src/state/`, `src/components/`, and `src/styles/` all exist
**And** no file under `src/lib/` imports React, `src/state/`, or `src/components/`
**And** the rule is recorded where a future contributor will see it (a comment in `src/lib/README.md` or equivalent)

**Given** `DESIGN.md`'s `colors`, `typography`, `spacing`, and `rounded` blocks
**When** `src/styles/tokens.css` is authored (UX-DR1, AD-11)
**Then** every key in all four blocks appears as a `:root` custom property named `--{block}-{key}` — for example `--colors-surface-app`, `--spacing-5`, `--rounded-md`
**And** an alias in `DESIGN.md` such as `{spacing.detail-pane-padding}` is emitted as a `var()` reference, not a flattened literal
**And** `DESIGN.md`'s `components.*` block is **not** transcribed as tokens
**And** no `prefers-color-scheme` block and no dark-mode token pairs exist anywhere

**Given** `DESIGN.md`'s layout and `EXPERIENCE.md`'s information architecture (UX-DR2, UX-DR6)
**When** `src/styles/app.css` and the shell components are authored
**Then** the app renders a full-width toolbar region above a two-pane split: a fixed `{spacing.sidebar-width}` (260px) sidebar on `{colors.surface-sidebar}` and a fluid detail pane on `{colors.surface-app}`, separated by a single hairline border
**And** the two panes scroll independently
**And** the layout is a single fixed desktop layout with no responsive breakpoints
**And** all component styling lives in `app.css` referencing `var(--token)` only, never a literal (AD-11)

**Given** the empty state is used in three places across later stories (UX-DR8)
**When** the `EmptyState` component is authored
**Then** it renders centered copy in `{typography.empty-state}` and `{colors.text-secondary}`, taking its message as a prop
**And** the shell renders it in both panes at cold open, so the app is presentable before any other story lands

**Given** the no-backend and read-only invariants (NFR-1, NFR-2, AD-12)
**When** the scaffold is complete
**Then** no HTTP client, analytics SDK, error-reporting SDK, router, state library, CSS framework, or UI component library is present in `package.json`
**And** the source contains no `fetch`, `XMLHttpRequest`, or `WebSocket` call, and no `localStorage`, `sessionStorage`, or `IndexedDB` access — verified by a search across `src/`
**And** no `import.meta.env` read appears outside Vite's own `DEV` / `PROD` flags

### Story 1.2: Shared types, file classification, and the single application store

As the student building this,
I want the shared data shapes, the one file classifier, and the one state store declared exactly once in fixed locations,
So that parallel stories cannot each invent an incompatible version of the types, classification, and state they all depend on.

**Acceptance Criteria:**

**Given** the architecture's closed type definitions
**When** `src/lib/types.ts` is authored
**Then** it declares `TreeNode` exactly as the closed discriminated union on `kind` specified in AD-18, with `children: TreeNode[]` on folders (`[]` when empty), optional `unreadable?: true`, and `meta: FileMeta` on files
**And** it declares `FileMeta` as `{ size: number; type: string | undefined; lastModified: number }` with all three fields **required** (AD-14)
**And** it declares `DeepDetail` as the exact three-member union in AD-7, with `dimensions` optional on the `'ok'` member (AD-21)
**And** it declares `DeepDetailHandler` as `(file: File) => Promise<DeepDetail>` (AD-16)

**Given** the single-classifier rule (AD-23)
**When** `src/lib/fileKind.ts` is authored
**Then** it exports one predicate `fileKind(node): 'folder' | 'image' | 'file'`, authored here because both the tree's icon (Story 1.6) and the deep-detail dispatch (Story 2.2) must derive from the same source
**And** the v1 image set is exactly `image/jpeg` and `image/png` by MIME, with `.jpg`, `.jpeg`, `.png` as the extension fallback when `meta.type` is `undefined`
**And** `.heic`, `.tiff`, `.gif`, `.webp`, and `.svg` are **not** images in v1

**Given** the single-store rule (AD-6)
**When** `src/state/appReducer.ts` is authored
**Then** `AppState` contains exactly `folderSource`, `rootNode`, `expandedPaths`, `selectedPath`, `focusedPath`, `deepDetail`, `pickerStatus`, `pickToken`, and `usingFallback`
**And** `PickerStatus` is declared here as `'idle' | 'picking' | 'ready' | 'denied'` — with no `'cancelled'` member (AD-20)
**And** `AppAction` is a discriminated union of past-tense facts: `PICK_STARTED`, `FOLDER_PICKED`, `PICKER_FAILED`, `NODE_TOGGLED`, `FILE_SELECTED`, `FOCUS_SET`, `DEEP_DETAIL_RESOLVED` — no action names a direction (AD-6)

**Given** a `FOLDER_PICKED` action carrying a new tree
**When** the reducer handles it
**Then** `rootNode` is replaced and `expandedPaths`, `selectedPath`, `focusedPath`, and `deepDetail` are all reset in the same reduction (AD-6)
**And** `focusedPath` is set to the first visible row of the new tree — never `""` and never a stale path — or to `undefined` in the single case where the new tree has no rows at all and no tree is rendered (AD-19)

**Given** a `FOLDER_PICKED` or `PICKER_FAILED` action whose `token` does not match `state.pickToken`
**When** the reducer handles it
**Then** the action is ignored entirely and state is returned unchanged (AD-20)

**Given** a `DEEP_DETAIL_RESOLVED` action whose `path` does not match `state.selectedPath`
**When** the reducer handles it
**Then** the result is discarded and state is returned unchanged (AD-13)

**Given** a `FILE_SELECTED` action for a path different from `state.selectedPath`
**When** the reducer handles it
**Then** it sets `selectedPath` and **clears `deepDetail` in the same reduction**, so one file's deep detail can never survive into another file's pane (AD-13)

**Given** a `FILE_SELECTED` action for the path already in `state.selectedPath`
**When** the reducer handles it
**Then** state is returned unchanged — no toggle-off, no deselect-to-empty (AD-6)

### Story 1.3: Read a folder through the File System Access API

As a user on a Chromium browser,
I want the app to read the folder I pick directly through the browser's native folder access,
So that I can browse it without uploading anything.

**Acceptance Criteria:**

**Given** the `FolderSource` port (AD-2, AD-3, AD-17)
**When** `src/lib/sources/FolderSource.ts` is authored
**Then** it declares an interface with `getFile(node: TreeNode): Promise<File | undefined>` and a root-tree accessor
**And** it lives entirely under `src/lib/sources/` with no React import

**Given** a user grants access to a folder containing nested subfolders and files
**When** the FSA adapter walks it (AD-5)
**Then** the entire tree is enumerated in one pass and returned fully materialized — no lazy per-expand reads
**And** every file node carries complete `FileMeta`, obtained by calling `handle.getFile()` once per file during the walk (AD-14)
**And** a `File.type` of `''` is normalized to `undefined` at the adapter boundary (AD-14)

**Given** the picked folder contains a subdirectory the browser cannot enumerate
**When** the walk reaches it
**Then** it yields `{ kind: 'folder', children: [], unreadable: true }` and **the walk continues** — the pick does not fail (AD-18)

**Given** the folder is opened with read access
**When** the picker is invoked
**Then** it is called as `showDirectoryPicker({ mode: 'read' })` and no write API (`createWritable`, `showSaveFilePicker`, `removeEntry`, `move`) appears anywhere in the codebase (NFR-2, AD-12)

**Given** a file whose permission has lapsed or which was moved since the pick
**When** `getFile` is called for it
**Then** it resolves `undefined` and **never rejects** (AD-17)

**Given** a folder containing a symlink cycle
**When** the walk runs
**Then** visited directories are tracked, the walk does not re-descend, and it terminates (AD-18)

### Story 1.4: Read a folder on browsers without the File System Access API

As a user on Safari or Firefox,
I want the app to fall back to the standard folder input and behave identically,
So that the demo works on my browser without any visible loss of function.

**Acceptance Criteria:**

**Given** a browser without `showDirectoryPicker`, or a context where it throws `SecurityError` (such as the built bundle opened from `file://`)
**When** `pickFolder.ts` performs capability detection
**Then** detection is a try/catch, not a `typeof` check, and a `SecurityError` routes to the fallback while the user's `AbortError` cancel does not (AD-2)
**And** `usingFallback` is set in the store

**Given** the `webkitdirectory` input returns a flat `File` list
**When** the fallback adapter builds the tree
**Then** it produces the same `TreeNode` shape as the FSA adapter, with `FileMeta` populated from the `File` objects it already holds (AD-14, AD-18)
**And** the first segment of `webkitRelativePath` becomes `rootNode.name` and is **stripped** from every descendant path, so AD-4's relative-path identity holds identically on both adapters (AD-22)

**Given** both adapters walking the same folder
**When** their trees are compared
**Then** siblings are ordered folders-before-files, then by `name.localeCompare(other, undefined, { numeric: true, sensitivity: 'base' })`, applied identically by both (AD-22)
**And** entries whose name begins with `.` are excluded by both
**And** the only permitted difference is that the fallback cannot observe empty subdirectories — a declared, accepted divergence (AD-22)

**Given** the fallback path has engaged
**When** detection completes
**Then** `usingFallback` is set to `true` in the store and stays `true` for the rest of the session, including across later picks
**And** this story sets the flag only; the badge that renders from it is built with the toolbar in Story 1.5

**Given** no code outside `src/lib/sources/`
**When** the codebase is searched
**Then** `showDirectoryPicker`, `FileSystemDirectoryHandle`, `FileSystemFileHandle`, and `webkitRelativePath` appear nowhere else (AD-2)
**And** no drag-and-drop folder handler exists — `DataTransferItem.webkitGetAsEntry` appears nowhere (AD-2, UX-DR13)

### Story 1.5: Choose a folder from the toolbar

As a user,
I want a clearly labeled button that opens my system's folder picker and shows me which folder I chose,
So that I can start browsing and always know what I am looking at.

**Acceptance Criteria:**

**Given** a cold open with no folder picked
**When** the app loads (UX-DR2, UX-DR8)
**Then** the toolbar renders full-width at `{spacing.toolbar-height}` on `{colors.surface-toolbar}` with a hairline bottom border, containing only the picker button labeled "Choose Folder"
**And** both the sidebar and the detail pane show the empty state "Choose a folder to get started." verbatim

**Given** the picker button at rest, under the pointer, and while pressed (UX-DR3)
**When** each state renders
**Then** it shows `{colors.surface-app}`, `{colors.surface-hover}`, and `{colors.surface-selected-inactive}` respectively, with a `{colors.border-hairline}` border at `{rounded.sm}`

**Given** `usingFallback` is true in the store (UX-DR9)
**When** the toolbar renders
**Then** the browser-fallback badge appears as a `{rounded.full}` pill in `{colors.surface-selected-inactive}` — the app's only pill — reading as status and not as an error
**And** it persists for the session once shown, including after a folder is picked

**Given** the user activates the picker button by mouse, `Enter`, or `Space`
**When** the native dialog opens (UX-DR3)
**Then** `PICK_STARTED` is dispatched, `pickToken` increments, `pickerStatus` becomes `'picking'`, and the button is disabled for the duration
**And** `PICK_STARTED` leaves `rootNode`, `selectedPath`, `expandedPaths`, and `focusedPath` untouched, so any previously picked folder's state survives the in-flight walk (AD-20)

**Given** a successful pick
**When** the walk completes (AD-20, AD-22)
**Then** `FOLDER_PICKED` replaces the tree atomically, `pickerStatus` becomes `'ready'`, the toolbar shows the picked folder's own name, and the button's label changes to "Choose a Different Folder"

**Given** the user dismisses the native dialog
**When** the picker returns `AbortError`
**Then** no state changes at all, no error is shown, and `pickerStatus` returns to its prior value (AD-20)

**Given** the browser or OS denies read access to the picked root
**When** the pick fails (UX-DR12)
**Then** `pickerStatus` becomes `'denied'` and a single inline message in `{colors.destructive}` appears near the picker button reading "Couldn't access that folder — try again."
**And** this is the only use of destructive color anywhere in the app
**And** the rest of the app stays in whatever state preceded the attempt

**Given** a second successful pick while a folder is already loaded
**When** the new tree lands
**Then** it fully replaces the old one with no merge, and selection, expansion, focus, and deep detail are all cleared (AD-6)

### Story 1.6: Browse the folder as an expandable tree

As a user,
I want to see my folder's full structure as a tree I can expand and collapse,
So that I can navigate to any file at any depth.

**Acceptance Criteria:**

**Given** a picked folder with nested subfolders
**When** the sidebar renders (UX-DR4, AD-22)
**Then** `rootNode` is **not** rendered as a row — its children are the level-1 rows
**And** each row is 28px tall with `{spacing.3}` horizontal padding, indenting `{spacing.4}` per depth level with no depth limit
**And** folder names render one font weight heavier than file names, with no size difference

**Given** the ARIA treeview contract (UX-DR10, AD-10)
**When** the tree is inspected
**Then** the container carries `role="tree"`, each row carries `role="treeitem"` and `aria-level`, folder rows carry `aria-expanded`, and the selected file row carries `aria-selected`

**Given** a folder row
**When** it renders (UX-DR4)
**Then** it shows a disclosure triangle visible at rest in `{colors.text-secondary}`, rotating 90° when expanded without changing color
**And** clicking anywhere on the row toggles expansion — the triangle is not an independently clickable target

**Given** a file row
**When** it renders
**Then** clicking anywhere on the row selects that file — dispatching `FILE_SELECTED { path }` — and re-clicking the already-selected row is a no-op
**And** the selected row carries `aria-selected="true"` and the selected background wash, so selection is visible in Epic 1 before any detail content exists
**And** it shows no disclosure triangle, and its icon is tinted by the `fileKind` predicate from Story 1.2: `{colors.icon-folder}`, `{colors.icon-file}`, or `{colors.icon-image}` (AD-23)
**And** the icon choice is **not** re-derived from `meta.type` or the extension here — `fileKind` is the only source
**And** every type icon carries an accessible name of "Folder", "File", or "Image file" (UX-DR11)

**Given** the tree is displayed
**When** rows are ordered
**Then** the tree renders them in the order the adapter supplied and **never sorts them itself** (AD-22)

**Given** a row under the pointer, a selected row, and a selected row while the tree does not hold focus
**When** each renders (UX-DR5)
**Then** they show `{colors.surface-hover}`, `{colors.surface-selected}`, and `{colors.surface-selected-inactive}` respectively, each at `{rounded.sm}`

**Given** a folder marked `unreadable`
**When** it renders (AD-18)
**Then** it appears as a normal collapsed folder row with `aria-expanded="false"` and no error copy or special affordance

**Given** a picked folder containing zero entries
**When** the sidebar renders (UX-DR8, AD-10)
**Then** the sidebar shows "This folder is empty." verbatim and **no `role="tree"` element is rendered at all**, so there is never a focusable tree container with no focusable row inside it

**Given** a folder is already displayed and the user starts a second pick
**When** `pickerStatus` is `'picking'` (AD-20)
**Then** the existing tree stays rendered and interactive until the new tree lands — the sidebar is never blanked mid-walk

### Story 1.7: Navigate the tree entirely by keyboard

As a keyboard user,
I want to move through the tree, open and close folders, and select files without touching the mouse,
So that no part of the app is reachable only by pointer.

**Acceptance Criteria:**

**Given** the tree holds one tab stop (UX-DR10, AD-10, AD-19)
**When** the user tabs through the page
**Then** the order is picker button → tree (a single stop) → detail pane content
**And** whenever a tree is rendered, exactly one row carries `tabIndex={0}`, driven solely by `focusedPath` from the store
**And** when the picked folder is empty no tree is rendered, so the tree contributes no tab stop and focus passes straight to the detail pane

**Given** focus is on a tree row
**When** the user presses `↑` or `↓`
**Then** focus moves to the previous or next **visible** row, computed in `SidebarTree` from the flattened visible-row list and dispatched as `FOCUS_SET { path }` — no action names a direction (AD-6)

**Given** focus is on a collapsed folder row
**When** the user presses `→`
**Then** the folder expands; pressing `→` again moves focus to its first child

**Given** focus is on an expanded folder row
**When** the user presses `←`
**Then** the folder collapses; pressing `←` on an already-collapsed row moves focus to its parent

**Given** focus is on a folder row
**When** the user presses `Enter` or `Space`
**Then** the folder toggles expansion, identically to a click (AD-10)

**Given** focus is on a file row
**When** the user presses `Enter` or `Space`
**Then** the file is selected and the detail pane populates

**Given** a collapse that hides the currently focused row
**When** the collapse is applied
**Then** `focusedPath` moves to the collapsing ancestor, so a rendered tree never loses its tab stop (AD-19)

**Given** any element with keyboard focus
**When** it renders (UX-DR10, NFR-4)
**Then** a visible focus outline using `{colors.focus-ring}` at 2px with 2px offset is shown and never suppressed

---

## Epic 2: Inspect what a file actually is

A user can click any file in the tree and see what the browser knows about it — name, size, type, and modification date for every file, and for images, the pixel dimensions plus whatever camera metadata the file carries.

### Story 2.1: See a file's basic details

As a user,
I want to click any file and see its name, size, type, and when it was last changed,
So that I can inspect a file without opening it.

**Acceptance Criteria:**

**Given** a folder is picked but nothing is selected
**When** the detail pane renders (UX-DR8)
**Then** it shows "Select a file to see its details." verbatim

**Given** the user clicks a file row
**When** the detail pane renders (UX-DR6, FR-3)
**Then** it shows the file name as the pane's largest text, followed by a "FILE INFO" section heading in tracked-out caps and metadata rows for Name, Size, Type, and Last Modified
**And** each metadata row renders its label above and its value below (AD-11)
**And** the pane uses `{spacing.5}` outer padding and scrolls independently of the sidebar

**Given** a file's raw `size` and `lastModified`
**When** they are displayed (AD conventions — sizes & dates)
**Then** size renders human-readable (e.g. "1.2 MB") and last-modified renders as a localized date and time, both formatted in `lib/format.ts` at render
**And** neither is ever stored pre-formatted in state

**Given** a file whose `meta.type` is `undefined`
**When** the detail pane renders (AD conventions — absence)
**Then** the Type row is simply not rendered — no blank row, no "unknown", no placeholder

**Given** the platform cannot expose owner, permissions, or creation date
**When** the detail pane renders
**Then** no row for any of them appears, and `lastModified` is never relabelled "Created" (conventions — "Data — what does not exist")

**Given** the user selects a different file
**When** the pane updates
**Then** its contents are fully replaced with no partial update and no transition animation

**Given** a file is selected
**When** the detail pane populates
**Then** no file content is read — FILE INFO comes entirely from the `TreeNode` already in the store (FR-3, AD-14)

### Story 2.2: See an image's dimensions and camera data

As a user,
I want a selected image to show its pixel dimensions and any camera metadata it carries,
So that I can see the browser reading real data out of the file's bytes, with no server involved.

**Acceptance Criteria:**

**Given** the deep-detail registry (AD-8, AD-16)
**When** `src/lib/detail/registry.ts` is authored
**Then** it exports one pure, synchronous `resolveHandler(node: TreeNode): DeepDetailHandler | undefined` that performs no I/O and holds no reference to a `FolderSource`
**And** it decides whether a node is an image by calling `fileKind` from Story 1.2 — never by re-deriving from `meta.type` or the extension, so the tree's image icon and this dispatch cannot disagree (AD-23)

**Given** the resolution effect (AD-13, AD-16)
**When** it is wired into `App.tsx`
**Then** it lives in `App.tsx` and not in `DetailPane`, because `App.tsx` is the only component holding both `folderSource` and `selectedPath`
**And** it calls `getFile`, passes the resulting `File` to the handler, and dispatches `DEEP_DETAIL_RESOLVED { path, detail }`

**Given** a selected JPEG or PNG
**When** `imageDetail.ts` parses it (AD-9, AD-15, AD-21)
**Then** it calls `ExifReader.load(file, { expanded: true })` exactly once, on the main thread
**And** `dimensions` is read from that same result's `file` group — with no `createImageBitmap`, no `new Image()`, and no object URLs

**Given** the EXIF allowlist (AD-15)
**When** the `exif` map is built
**Then** it contains only `Make`, `Model`, `DateTimeOriginal`, `GPSLatitude`, and `GPSLongitude`, in that render order, drawn only from the `exif` and `gps` groups
**And** each value is that tag's `.description` string verbatim
**And** the `file`, `iptc`, `xmp`, `icc`, `Thumbnail`, and `MakerNote` groups never contribute a member — so a plain PNG's `Bit Depth` / `Interlace` / `Color Components` never appear
**And** a tag absent from the parse is absent from the map — never `''`, never "unknown"

**Given** an image with dimensions and at least one allowlisted EXIF field
**When** the detail pane renders (UX-DR6, UX-DR7, FR-4)
**Then** an "IMAGE" section shows Width and Height below FILE INFO
**And** an "EXIF" block renders as a tonal inset on `{colors.surface-sidebar}` at `{rounded.md}` with a hairline border and no shadow, one metadata row per present field

**Given** an image carrying no allowlisted EXIF fields
**When** it resolves (AD-7, AD-15)
**Then** the result is `{ status: 'ok' }` with an empty `exif` map — **not** `'unreadable'`
**And** Width and Height still render
**And** the EXIF block is omitted entirely — no empty panel, no "No EXIF data" placeholder, no error

**Given** an image whose parse yields no image size
**When** it renders (AD-21)
**Then** `dimensions` is absent, the Width and Height rows are simply not rendered, and the EXIF block still renders if the map is non-empty

**Given** an EXIF-rotated JPEG
**When** dimensions render (AD-21)
**Then** the values are the **encoded** pixel dimensions; `Orientation` is neither applied nor displayed
**And** `0` is never displayed as a dimension

**Given** a file that is not an image
**When** it is selected (FR-4, AD-8)
**Then** `resolveHandler` returns `undefined`, the resolved detail is `{ status: 'not-applicable' }`, no bytes are read, and no IMAGE or EXIF section renders at all — not collapsed, not grayed, simply absent

**Given** `getFile` resolves `undefined` (AD-17)
**When** the effect handles it
**Then** it dispatches `{ status: 'unreadable' }`, the handler is never invoked, and a single `console.warn` naming the path is emitted from the effect — never from a render path
**And** the pane renders exactly as it would for `'not-applicable'`: nothing, no error

**Given** a file is selected and its deep detail has not yet resolved
**When** the detail pane renders (AD-13)
**Then** FILE INFO renders immediately from the `TreeNode`, and the IMAGE and EXIF sections mount only when the result arrives — with no spinner, no skeleton, and no blanked pane

**Given** a rapid selection change while a parse is in flight
**When** the earlier result arrives after the selection moved (AD-13)
**Then** the reducer discards it, and the pane never shows one file's name beside another file's camera data

### Story 2.3: Demo readiness pass

As the student presenting this,
I want the full demo path verified end to end across both browser paths and a varied set of test images,
So that nothing fails in front of the grader.

**Acceptance Criteria:**

**Given** the complete journey UJ-1 on a Chromium browser
**When** it is walked live — pick folder → expand nested folders → select a plain file → select an image with EXIF (PRD SM-1)
**Then** every step completes with no visible error, no unhandled promise rejection, and no console error

**Given** a browser without the File System Access API, or the built bundle opened from `file://`
**When** the same journey is walked (NFR-3, AD-2)
**Then** the fallback engages automatically, the badge appears, and every remaining step is identical from the viewer's point of view

**Given** a set of test images rather than one cherry-picked file (PRD SM-2)
**When** each is selected
**Then** the set includes at least: a JPEG with full EXIF including GPS, a JPEG with partial EXIF, a PNG with no EXIF, and a non-image file
**And** each renders correctly per Story 2.2's rules, with the EXIF block appearing and disappearing as expected and no error in any case

**Given** the no-network and no-persistence invariants (NFR-1, AD-12)
**When** the full journey is walked with the browser's network and application panels open
**Then** zero requests are recorded after the initial page and asset load
**And** `localStorage`, `sessionStorage`, and IndexedDB are all empty at the end of the journey
**And** reloading the page returns the app to its cold-open state with no folder or selection restored

**Given** the read-only invariant (NFR-2, AD-12)
**When** the folder is picked
**Then** the OS permission prompt requests read access only, and no write prompt ever appears

**Given** the accessibility floor (NFR-4, UX-DR10, UX-DR14)
**When** the app is audited
**Then** the entire journey is completable by keyboard alone with a visible focus indicator at every step
**And** `{colors.text-secondary}` measures ≥ 4.5:1 against both `{colors.surface-app}` and `{colors.surface-sidebar}` — the latter measured inside the EXIF block, where it grounds every row

**Given** the visual bans (UX-DR13)
**When** the stylesheet is reviewed
**Then** no `box-shadow`, no gradient, no second chromatic accent, no dark-mode block, and no responsive breakpoint appears
**And** the disclosure triangle is visible at rest rather than revealed on hover
**And** no copy anywhere contains an emoji or an exclamation mark
