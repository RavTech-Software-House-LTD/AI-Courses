---
title: File Browser
created: 2026-08-20
updated: 2026-08-20
status: draft
---

# PRD: File Browser
*Working title — confirm.*

## 0. Document Purpose

This PRD scopes a course-assignment proof of concept: a browser-only app that lets a user pick a local folder, browse it as a tree, and inspect a selected file's details. It builds on the [product brief](../../briefs/brief-file-browser-2026-08-20/brief.md) and the prior brainstorming session, which already resolved the project's core technical risk (what file metadata a browser can actually read without a server). Features are grouped with functional requirements (FRs) nested underneath; `[ASSUMPTION]` tags mark places inferred without confirmation and are indexed in §9.

## 1. Vision

File Browser proves that a browser tab, with no backend and no upload step, can act like a lightweight file explorer: open a folder, see its structure, click into a file, and see what's true about it. The whole interaction happens client-side — nothing about the user's filesystem ever leaves the machine.

The demo has one job: make the feasibility finding visible. A grader (or anyone watching) should be able to watch a folder get picked, watch its tree render, click around, and see both the metadata every file gives up for free (name, size, type, last-modified) and at least one class of detail that took real parsing work to extract (starting with image dimensions and EXIF data).

## 2. Target User

### 2.1 Jobs To Be Done

- As the student building this, I need a scope I can finish and demo confidently, and a live proof that browser-only file introspection actually works.
- As the grader watching the demo, I need to see the app do the thing the assignment asked for — open a folder, browse it, inspect a file — without errors, and see evidence that "deeper" detail extraction was attempted, not just the free metadata.

### 2.2 Key User Journeys

- **UJ-1.** The student opens the app, picks a folder from their own machine, expands a few subfolders in the sidebar tree, clicks a file to see its name/size/type/last-modified in the detail pane, then clicks an image file to show dimensions and EXIF data appearing alongside the basic metadata — end to end, live, no errors. [ASSUMPTION: single lightweight journey is sufficient given there's one real operator role (the presenter); no multi-actor or multi-session flow to capture.]

## 3. Glossary

- **File System Access API** — Browser API (`showDirectoryPicker`) that lets a page request read access to a local folder and walk its contents, with user permission, entirely client-side.
- **`webkitdirectory` fallback** — A `<input type="file" webkitdirectory>` element used as an alternate folder-selection mechanism on browsers without File System Access API support; yields an equivalent flat list of `File` objects with relative paths.
- **File object** — The browser's in-memory representation of a selected file, exposing `name`, `size`, `type` (MIME type), and `lastModified` without reading file contents.
- **Sidebar tree** — The expandable/collapsible folder/file hierarchy rendered from the selected folder's contents.
- **Detail pane** — The panel that displays the selected file's metadata.
- **Free metadata** — The File object fields available with no file-content read: name, size, type, last-modified.
- **Deep detail** — Metadata that requires reading and parsing a file's bytes client-side (e.g., image dimensions, EXIF data); available only for supported file types.

## 4. Features

### 4.1 Folder Selection

**Description:** The entry point of the app. The user triggers a folder picker; the browser's native OS dialog opens; on selection, the app gains read access to that folder's structure with no network request or upload. Realizes UJ-1.

#### FR-1: Select a local folder

User can select a folder from their local machine via the File System Access API, with an `<input webkitdirectory>` fallback on browsers that don't support it.

**Consequences (testable):**
- Triggering the picker opens the OS-native folder selection dialog.
- On selection, the app has the folder's name and full entry list without any network request.
- On a browser without File System Access API support, the fallback input achieves the same outcome (folder name + entries available client-side). [ASSUMPTION: Safari/Firefox fall back to `webkitdirectory`; not separately verified per browser — see Open Questions.]

### 4.2 Sidebar Tree View

**Description:** Renders the selected folder as an expandable/collapsible tree. Realizes UJ-1.

#### FR-2: Browse folder structure as a tree

User can view the selected folder's contents as a file/folder tree in the sidebar and expand or collapse nested folders.

**Consequences (testable):**
- Nested folders render as nested tree nodes; folders are visually distinct from files.
- Clicking a folder node toggles its expanded/collapsed state without reloading the tree.
- The tree reflects the full folder contents available from the File System Access API / fallback read (no pagination or depth limit for v1). [ASSUMPTION: no perf target for very large folders — this is a demo, not a production file manager.]

### 4.3 File Detail Pane

**Description:** Clicking any file in the tree shows its available metadata in a pane alongside the tree. Realizes UJ-1.

#### FR-3: View a file's free metadata

User can click a file in the tree and see its name, human-readable size, MIME type, and last-modified date/time in the detail pane.

**Consequences (testable):**
- Selecting a file populates the detail pane with name, size, type, and last-modified.
- Selecting a different file replaces the pane's contents; nothing is selected shows an empty state.
- No file-content read occurs for this tier of detail — matches the brainstorm's feasibility finding.

### 4.4 Deep Detail Showcase — Image Metadata

**Description:** For image files, the app reads file bytes client-side to extract dimensions and EXIF data, demonstrating that "free" File-object metadata is not the ceiling. Realizes UJ-1. [ASSUMPTION: image files (dimensions + EXIF) chosen as the v1 deep-detail showcase over PDF page count, per the brief's open question — most broadly demoable across common file types. Confirm before implementation.]

#### FR-4: View image dimensions and EXIF data

For selected image files (jpg/png at minimum), user can see pixel width/height and, where present in the file, EXIF fields (e.g., camera make/model, date taken, GPS) in the detail pane, in addition to the free metadata from FR-3.

**Consequences (testable):**
- Selecting a supported image file shows pixel width/height alongside the FR-3 fields.
- EXIF fields display when present in the file; absent EXIF data degrades gracefully (no error, fields simply omitted).
- Selecting a non-image file does not attempt this parsing and shows only FR-3's free metadata.

**Out of Scope:**
- Other deep-detail types (PDF page count, file hashes, etc.) — deferred; see §6.2.

## 5. Non-Goals (Explicit)

- Not a file manager: no editing, uploading, or writing back to disk.
- No server or backend component of any kind; no persistence across sessions.
- No OS-level metadata (owner, permissions, creation date) — confirmed unavailable to browser APIs, not a scoping choice.
- No search, multi-file selection, drag-and-drop, or other file-manager conveniences beyond browse-and-inspect.

## 6. MVP Scope

### 6.1 In Scope
- Folder selection via File System Access API with `webkitdirectory` fallback (FR-1)
- Sidebar tree view with expand/collapse (FR-2)
- Click-to-select file with free-metadata detail pane (FR-3)
- Image dimensions + EXIF as the deep-detail showcase (FR-4)

### 6.2 Out of Scope for MVP
- Additional deep-detail types beyond images (PDF page count, file hashes) — deferred to v2 if time allows; [NOTE FOR PM] revisit if the rubric rewards breadth over one well-executed showcase.
- File editing, upload, or write-back
- Any server/backend or persistence
- OS-level metadata (owner, permissions, creation date) — platform limitation
- Search, multi-file selection, drag-and-drop

## 7. Success Metrics

Hobby/course-POC scale — kept intentionally light.

**Primary**
- **SM-1**: The full demo path (pick folder → browse tree → select file → see free metadata → select image → see deep detail) completes live with no errors. Validates FR-1, FR-2, FR-3, FR-4.

**Secondary**
- **SM-2**: Image metadata (FR-4) renders correctly across a small set of test images with and without EXIF data, not just one cherry-picked file.

**Counter-metrics (do not optimize)**
- **SM-C1**: Time spent adding additional deep-detail types beyond images. Counterbalances SM-2 — one reliable showcase beats several half-finished ones, and this is a scoped assignment with a deadline, not an open-ended tool.

## 8. Open Questions

1. What does the actual assignment rubric require (specific features, writeup, presentation format, deadline)? [carried over from brief — still unresolved]
2. Is image metadata (dimensions + EXIF) confirmed as the deep-detail showcase for FR-4, or should it be PDF page count or something else?
3. Is there a hard browser-support requirement (e.g., must work in Safari), which would make the `webkitdirectory` fallback path (not just the File System Access API path) mandatory to test before the demo?
4. Is a second deep-detail type (§6.2) worth adding if time permits, or does one well-executed showcase satisfy the rubric?

## 9. Assumptions Index

- §2.2 — Single lightweight user journey is sufficient; no multi-actor/multi-session flow.
- §4.1 (FR-1) — Safari/Firefox are assumed to fall back to `webkitdirectory` without separate per-browser verification.
- §4.2 (FR-2) — No performance target for very large folders; this is a demo, not a production file manager.
- §4.4 (FR-4) — Image files (dimensions + EXIF) chosen as the v1 deep-detail showcase over PDF page count.
