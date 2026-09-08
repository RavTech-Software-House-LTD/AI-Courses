---
name: File Browser
status: draft
updated: 2026-08-20
sources:
  - _bmad-output/planning-artifacts/briefs/brief-file-browser-2026-08-20/brief.md
  - _bmad-output/planning-artifacts/prds/prd-file-browser-2026-08-20/prd.md
---

# File Browser — Experience Spine

> Course-assignment demo. Single-surface, browser-only, no backend/accounts/persistence. Paired with `DESIGN.md` (macOS Finder-inspired, light mode only). One documented journey (UJ-1): pick folder → expand tree → select file → view metadata → select image → view EXIF.
>
> **spec-image-preview (2026-09-07):** reverses this document's earlier "no thumbnail previews" assumption (former Accessibility Floor line, now corrected below). Selecting a jpg/png now also renders the image itself in a third pane, to the right of the detail pane. See the Information Architecture, Component Patterns, and State Patterns rows added below.

## Foundation

Single-page web app, browser-only, no backend, no accounts, no persistence across sessions — a course-assignment proof of concept, not a product. No named UI system: this is a hand-built interface, not built on shadcn/MUI/an internal design system — `DESIGN.md` is the sole visual identity source, defining the macOS Finder-inspired light-mode look from scratch.

Two operators, no accounts: the grader watches a live or recorded demo; the student runs it. There is no multi-user, multi-session, or returning-user concept — every load starts from zero, no folder or selection state survives a refresh.

Desktop-oriented, single fixed layout. [ASSUMPTION] No responsive breakpoints are defined — this is presented live or recorded on a laptop/desktop screen; a Responsive & Platform section is omitted as inapplicable rather than dropped by oversight. An Inspiration & Anti-patterns section is likewise omitted: "macOS Finder-like" is a visual direction recorded in `DESIGN.md`, not a set of experience-level pattern lifts or rejects — there is no second reference product being compared against, and the PRD names no rejected alternatives at the experience layer.

## Information Architecture

| Surface / state | Reached from | Purpose |
|---|---|---|
| Pre-pick (empty app) | App load (cold) | Toolbar + empty sidebar/detail area, prompts the user to choose a folder |
| Sidebar tree | Folder picked via toolbar trigger | Expandable/collapsible folder+file hierarchy for the picked folder |
| Detail pane — no selection | Folder picked, no file clicked yet | Empty state, waiting for a click |
| Detail pane — file selected | Click a file row in the sidebar | Free metadata (name, size, MIME type, last-modified) |
| Detail pane — image selected | Click an image file row (jpg/png at minimum) | Free metadata + pixel dimensions + EXIF fields (when present) |
| Image preview pane | Click an image file row (jpg/png at minimum) | A third pane, right of the detail pane, rendering the selected image itself, scaled to fit; not present for any other selection (no PRD FR — this capability was added by `spec-image-preview.md`, after the original PRD) |

Realizes UJ-1 (the brief/PRD's single documented journey) end to end: FR-1 (Pre-pick → Sidebar tree, via the folder-picker button), FR-2 (Sidebar tree's expand/collapse), FR-3 (Detail pane — file selected), FR-4 (Detail pane — image selected).

There is no navigation beyond this: no routes, no back/forward, no deep links. The toolbar (`{components.toolbar}`) holds the single global action — the folder-picker trigger — and, once a folder is picked, displays its name. The sidebar is always the tree; the detail pane always mirrors whatever is currently selected in the tree. Nothing stacks — there are no modals in this app beyond the browser's own native folder-picker dialog, which is OS chrome, not app UI.

→ Composition reference: [mockups/key-empty-state.html](mockups/key-empty-state.html) (pre-pick) and [mockups/key-file-selected-exif.html](mockups/key-file-selected-exif.html) (image selected, EXIF present) illustrate the two load-bearing states; the remaining IA rows (tree expanded, non-image file selected, no-selection) are spine-only. Mocks illustrate — this spine and `DESIGN.md` remain the contract and win on any conflict.

## Voice and Tone

Microcopy only. Brand voice and aesthetic posture live in `DESIGN.md`. [ASSUMPTION] All copy below is drafted, not sourced from the brief/PRD, which specify behavior but not exact strings.

| Do | Don't |
|---|---|
| "Choose a folder to get started." | "Welcome! Let's explore your files! 📁" |
| "Select a file to see its details." | "Nothing selected yet — click something!" |
| "No EXIF data found in this image." (only shown if the app chooses to state absence explicitly — see State Patterns) | "⚠ EXIF data missing or corrupted" |
| "Your browser doesn't support direct folder access — using the fallback picker." | "Error: File System Access API unavailable" |
| Plain, factual, short sentences. | Exclamation marks, emoji, gamified language — there is no user retention story here. |

## Component Patterns

Behavioral. Visual specs live in `DESIGN.md.Components`.

| Component | Use | Behavioral rules |
|---|---|---|
| Folder-picker button (`{components.folder-picker-button}`) | Toolbar | Click opens the native OS folder picker (File System Access API `showDirectoryPicker`, or the `webkitdirectory` `<input>` fallback). Disabled/no-op while a picker dialog is already open. On successful pick, the toolbar's folder-name label updates and the button's own label switches from "Choose Folder" to "Choose a Different Folder"; the button remains available to pick a different folder at any time, replacing the current tree. |
| Sidebar tree row (`{components.tree-row}`) | Sidebar | Folder rows: click anywhere on the row toggles expand/collapse (not just the disclosure triangle — a larger hit target than Finder's own triangle-only toggle, since this is a course demo and dependable interaction beats fidelity). File rows: click selects the file and populates the detail pane; re-clicking an already-selected file is a no-op (no toggle-off, no deselect-to-empty). |
| Disclosure triangle (`{components.disclosure-triangle}`) | Folder rows only | Purely visual state indicator of the row's own expand/collapse click handler — not an independently clickable target, per the row rule above. |
| Detail pane (`{components.detail-pane}`) | Right pane | Fully replaces its contents on every new file selection — no partial update, no transition animation required. Scrolls independently of the sidebar if content overflows. Shows `{components.empty-state}` copy (Voice and Tone) when nothing is selected — see State Patterns. |
| Metadata row (`{components.metadata-row}`) | Detail pane | One label/value pair per fact (Name, Size, Type, Last Modified, and for images: Width, Height, plus EXIF fields). Size is rendered human-readable (e.g., "1.2 MB"), never raw bytes. Last-modified is rendered as a localized date/time, never a raw timestamp. |
| Section heading (`{components.section-heading}`) | Detail pane | Non-interactive label grouping metadata rows ("FILE INFO", "IMAGE", "EXIF"). Appears once per group, only when the group has at least one row to show — never rendered above an empty group. |
| EXIF block (`{components.exif-block}`) | Detail pane, images only | Renders only when the selected file is a supported image type (jpg/png at minimum) AND at least one EXIF field is present. Each present field (camera make/model, date taken, GPS) gets its own metadata row; absent individual fields within an otherwise-present EXIF block are simply omitted, not shown as blank. Never attempted for non-image files — no parsing, no block, no placeholder. |
| Browser-fallback badge (`{components.browser-fallback-badge}`) | Toolbar, conditional | Appears only when `showDirectoryPicker` is unavailable and the app has engaged the `webkitdirectory` fallback. Persists for the session once shown; it does not disappear after the folder is picked. |
| Image preview pane (`{components.image-preview-pane}`) | Right of the detail pane, conditional | Mounts only when the selected file is classified `'image'` by `fileKind` (jpg/png) — not present for any other selection, and the detail pane stays full-width when it is absent. Unlike the EXIF block, it has no further condition: it mounts for every image, including one with no EXIF data at all. Renders the file itself via an `<img>`, scaled with `object-fit: contain` and never upscaled past its natural pixel size. No zoom, pan, rotate, or fullscreen. If the bytes cannot be read or the browser cannot decode them, the pane shows nothing — no broken-image icon, no error text. |

## State Patterns

| State | Surface | Treatment |
|---|---|---|
| Cold open, no folder picked | Whole app | Toolbar shows the picker trigger only. Sidebar and detail pane both show the empty-state copy ("Choose a folder to get started."). Mock: [mockups/key-empty-state.html](mockups/key-empty-state.html). |
| Folder picked, tree rendered | Sidebar | Full hierarchy renders immediately — reading the folder's entry list is fast enough on File System Access API / `webkitdirectory` that no separate loading/skeleton state is specified. [ASSUMPTION] No loading spinner defined; if a very large folder makes the read perceptibly slow, degrade to leaving the previous tree visible until the new one is ready rather than blanking the sidebar. |
| Folder picked, zero entries | Sidebar | [ASSUMPTION] Not addressed upstream. Sidebar shows `{components.empty-state}` copy: "This folder is empty." Detail pane stays in its own no-selection empty state — there is nothing to select. |
| No file selected (folder picked) | Detail pane | Empty state: "Select a file to see its details." |
| Selected row, tree loses keyboard focus | Sidebar | The previously selected file row switches from `{components.tree-row-selected}` (`{colors.surface-selected}`, blue wash) to `{components.tree-row-selected-inactive}` (`{colors.surface-selected-inactive}`, neutral gray wash) — mirrors Finder's own "selected but not focused" treatment. The detail pane's contents are unaffected; selection itself does not change, only its visual weight. |
| File selected — non-image | Detail pane | Name, size, type, last-modified only. No image-specific section rendered at all — not collapsed, not grayed out, simply absent. |
| File selected — image, EXIF present | Detail pane | Free metadata + Width/Height + EXIF block with whatever fields are present. This is the flow's climax state (see Key Flows). Mock: [mockups/key-file-selected-exif.html](mockups/key-file-selected-exif.html). |
| File selected — image, EXIF absent | Detail pane | Free metadata + Width/Height. No EXIF block rendered, no error, no "no EXIF data" placeholder box — this is the graceful-degradation path the PRD (FR-4) calls out explicitly. [ASSUMPTION] Chose fully-omit over an explicit "No EXIF data found" line (offered as an alternative in Voice and Tone) — silence reads cleaner for a demo than a state that could look like an error. |
| File selected — image | Image preview pane | Mounts alongside the detail pane and renders the selected image via an object URL built from the same `File` already read for EXIF/dimensions — no second read, no upload, no fetch. The pane clears (unmounts) the instant a non-image file or nothing is selected (folders are never selectable — a folder row toggles expand/collapse, never a selection). A re-selection before the previous preview's bytes finished loading shows only the latest selection; the superseded object URL is revoked, never left allocated. |
| File selected — image, bytes unreadable or undecodable | Image preview pane | No image renders and the pane shows nothing (not a broken-image icon, not an error) — silent, matching the detail pane's own graceful-degradation posture above. |
| Unsupported browser | Toolbar | `{components.browser-fallback-badge}` appears; picker trigger still works via `webkitdirectory`. No blocking error screen — the fallback is a first-class path, not a failure. |
| Picker dismissed / cancelled by user | Whole app | No change from whatever state preceded it (stays cold-open, or keeps the previously picked folder's tree if one exists). Never shown as an error. |
| Picker permission denied | Toolbar / whole app | [ASSUMPTION] Not addressed upstream. The one true error case: the OS/browser denies read access after the user picks a folder (distinct from cancelling the dialog, which is not an error — see above). Shows a single inline message in `{colors.destructive}` near the folder-picker button (e.g., "Couldn't access that folder — try again."); app otherwise stays in whatever state preceded the attempt. This is the only place `{colors.destructive}` is used, per `DESIGN.md`. |
| Re-picking a folder | Whole app | New pick fully replaces the sidebar tree and clears the detail pane back to its no-selection empty state — no merge of old and new trees. |

## Interaction Primitives

- Click the toolbar trigger to open the native folder picker (mouse or keyboard-activated button — `Enter`/`Space` when focused).
- Click a folder row to toggle expand/collapse. Click a file row to select it and populate the detail pane.
- Keyboard nav within the tree: `↑`/`↓` moves focus between visible rows, `→` expands a focused folder (or moves into its first child if already expanded), `←` collapses a focused folder (or moves focus to its parent if already collapsed), `Enter`/`Space` selects a focused file row. [ASSUMPTION] Exact key mapping is inferred from standard tree-widget conventions (WAI-ARIA Treeview pattern) — not specified upstream, since no keyboard-nav requirement was stated in the PRD; included to meet the accessibility floor below.
- No drag, no multi-select, no context menu, no double-click distinct from single-click — all explicitly out of scope per the PRD's non-goals.
- **Banned:** hover-only affordances (the disclosure triangle must be visible at rest, not revealed on hover, since this is a mouse-and-keyboard demo with no touch requirement stated but no hover-dependency assumption either), any drag-and-drop, any file-content editing affordance.

## Accessibility Floor

[ASSUMPTION] No accessibility or compliance mandate was stated upstream; the following is treated as a sensible floor for a screen-shared live demo, not a compliance program. Visual contrast values and targets live in `DESIGN.md.Colors` (`{colors.text-secondary}` is stated there at ≥ 4.5:1 AA against both `{colors.surface-app}` and `{colors.surface-sidebar}`).

- The sidebar tree uses semantic tree roles: `role="tree"` on the container, `role="treeitem"` per row, `aria-expanded="true|false"` on folder rows, `aria-selected` on the currently selected file row.
- Every interactive element (toolbar trigger, tree rows) reachable and operable by keyboard alone, per Interaction Primitives above — no mouse-only path to any state.
- Visible focus outline (`{components.focus-outline}`, using `{colors.focus-ring}`) on the toolbar trigger and the focused tree row at all times when keyboard focus is present — never suppressed.
- Folder/file/image type icons in the tree (`{colors.icon-folder}` / `{colors.icon-file}` / `{colors.icon-image}`) carry an accessible name (e.g., "Folder", "File", "Image file") for assistive tech, since the type distinction is otherwise conveyed by color/shape alone.
- **spec-image-preview reverses the assumption formerly recorded here.** A rendered image preview is now shown for a jpg/png selection (see Information Architecture and Component Patterns above), superseding the earlier "[ASSUMPTION] No thumbnail previews are shown in this app" line. The preview `<img>` carries `alt=""` rather than descriptive alt text: the file's own name is already the detail pane's heading immediately to its left, so a repeated text alternative would be redundant, and the image is presented for visual inspection, not as content a non-visual user could otherwise act on.
- `Tab` order follows reading order: toolbar trigger → tree (as a single stop, internal nav via arrow keys per the Treeview pattern) → detail pane content.
- The image preview pane (`{components.image-preview-pane}`) is a landmark (`<aside aria-label="Image preview">`) but holds no focusable content — the `<img>` itself is not a tab stop — so its presence or absence never changes the `Tab` order above.

## Key Flows

### Flow 1 — Live demo walkthrough (UJ-1; the student, presenting to the grader)

Mocks: [mockups/key-empty-state.html](mockups/key-empty-state.html) (step 1) · [mockups/key-file-selected-exif.html](mockups/key-file-selected-exif.html) (step 7, climax).

1. The student opens the app in a browser tab. Cold-open state: toolbar shows the folder-picker trigger; sidebar and detail pane both show empty-state copy.
2. The student clicks the trigger. The browser's native OS folder-picker dialog opens (File System Access API, or the `webkitdirectory` fallback with `{components.browser-fallback-badge}` visible if triggered).
3. The student picks a folder from their own machine. The dialog closes; the sidebar renders the full folder tree; the toolbar now shows the folder's name.
4. The student clicks into a few nested folders, watching disclosure triangles rotate and child rows appear — demonstrating the tree has no depth limit.
5. The student clicks a plain file (e.g., a text or code file). The detail pane populates with name, human-readable size, MIME type, and last-modified date/time — the "free metadata" tier, with no file-content read.
6. The student clicks an image file (jpg/png). The detail pane fully re-renders.
7. **Climax:** alongside the same free metadata fields, pixel width/height appear, and — if the image carries EXIF data — the EXIF block (`{components.exif-block}`) appears beneath it with camera make/model, date taken, and/or GPS fields. A third pane (`{components.image-preview-pane}`) opens to the right of the detail pane, showing the image itself, scaled to fit. This is the moment the demo proves its thesis: the browser read past the free File-object fields into the file's actual bytes, client-side, with no server and no upload.

Failure paths:
- Student cancels the folder picker mid-dialog → no state change, app stays exactly as it was before the click (see State Patterns).
- Chosen image has no EXIF data → Width/Height still shown, EXIF block silently omitted, no error surfaced — the demo continues without a visible hiccup (this is itself worth narrating live: "and here's the graceful case where EXIF is absent").
- Browser lacks File System Access API support → fallback engages automatically at step 2 with the badge shown; the remaining steps are identical from the student's and grader's point of view.
