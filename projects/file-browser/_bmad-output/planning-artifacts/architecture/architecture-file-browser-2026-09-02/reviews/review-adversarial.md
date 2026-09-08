---
name: 'Adversarial Review — File Browser Architecture Spine'
type: review
lens: adversarial-divergence
target: ARCHITECTURE-SPINE.md
altitude: feature
created: '2026-09-05'
sources:
  - _bmad-output/planning-artifacts/architecture/architecture-file-browser-2026-09-02/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/prds/prd-file-browser-2026-08-20/prd.md
  - _bmad-output/planning-artifacts/ux-designs/ux-file-browser-2026-08-20/DESIGN.md
  - _bmad-output/planning-artifacts/ux-designs/ux-file-browser-2026-08-20/EXPERIENCE.md
---

# Adversarial Review — Architecture Spine, File Browser

## Method

The lens: *construct two units one level down that each obey every AD to the letter yet still build incompatibly.* The spine is at **feature** altitude, so "one level down" is two epics or two stories, built by different agents in different sessions whose only shared artifact is `ARCHITECTURE-SPINE.md`. Each pair below names the two units, quotes the AD text each unit is faithfully following, and shows the concrete incompatible artifact — a type that will not unify, a piece of state with two owners, two code paths producing different behavior for the same user action, or a shared file both would edit differently.

Every pair ends with a **named proposed AD** — either new (`AD-13` …) or a tightening that replaces specific sentence text — because "add an AD" is not a fix.

**Verdict:** the spine is well above average for its altitude — AD-2/AD-3/AD-4/AD-7 each pre-empt a real divergence, and the Deferred section is honest. But the spine fixes the *port* and leaves the *payload* open. Fifteen constructible divergence pairs follow; three are demo-breaking.

---

## P1 — CRITICAL — `deepDetail` has two legitimate owners, and neither owner is required to path-check a stale result

**Unit A — Story "Detail pane resolves and renders image deep detail."**
Obeys AD-8: *"The detail pane asks one registry — keyed on MIME type with an extension allowlist fallback — for the handler that applies to a node."* Obeys AD-6's exemption: *"Purely local, unobservable UI state (e.g. a scroll position) is exempt."* Obeys the spine's own selection sequence diagram, which draws `D->>R: resolve handler for node` and `R-->>D: DeepDetail union` — the union goes to the Detail Pane, never through the store.

```tsx
// components/DetailPane.tsx  (Unit A)
const [detail, setDetail] = useState<DeepDetail | undefined>(undefined);
useEffect(() => {
  const node = findNode(rootNode, selectedPath);
  resolveDeepDetail(node, folderSource).then(setDetail);
}, [selectedPath]);
```

**Unit B — Story "Reducer holds resolved deep detail."**
Obeys AD-6: *"All cross-component state … lives in one `useReducer` store at the App root and changes only by dispatching a named action. No component below the root holds `useState` for anything another component can observe."* Obeys the spine's own ER diagram, which states `APP_STATE ||--o| TREE_NODE` and `TREE_NODE ||--o| DEEP_DETAIL : "resolved on selection"` — deep detail is modelled as reachable from app state. Obeys the actions convention by adding `DEEP_DETAIL_RESOLVED`.

```ts
// state/appReducer.ts  (Unit B)
type AppState = { …; deepDetail?: DeepDetail };
case 'DEEP_DETAIL_RESOLVED': return { ...state, deepDetail: action.detail };
```

**The artifact.** Two owners of one entity. The spine contradicts itself between two of its own diagrams, and AD-6's enumerated state list (`folderSource`, `rootNode`, `expandedPaths`, `selectedPath`, `pickerStatus`, `usingFallback`) simply omits `deepDetail`, so both readings are literal-compliant. When both stories land, `DetailPane` reads `state.deepDetail` in one branch and its own `detail` in another; the two disagree on every render and the pane flickers between them.

**The race, which neither unit is told to handle.** User clicks `a.jpg`, then clicks `b.jpg` 100 ms later while `a.jpg`'s `getFile` + parse is in flight. Unit A's effect has no cancellation flag, so `a.jpg`'s result lands in `setDetail` after `selectedPath === 'b.jpg'` — **the demo shows b.jpg's name and size next to a.jpg's camera and GPS.** Unit B's `DEEP_DETAIL_RESOLVED` carries no path, so its reducer cannot discard the stale result either. Nothing in AD-6, AD-7, or AD-8 mentions ordering, cancellation, or identity of an async result. This is the single most likely way SM-1 ("completes live with no errors") fails silently in front of the grader — it produces wrong data, not an error.

**The second half of the same seam — no `'pending'` state exists.** AD-7 fixes the union as `{ status: 'not-applicable' } | { status: 'ok', dimensions, exif } | { status: 'unreadable' }`. There is no member for "in flight," so a builder must represent loading outside the union. `EXPERIENCE.md` says the detail pane *"fully replaces its contents on every new file selection — no partial update."* Unit A renders FILE INFO synchronously and appends IMAGE/EXIF when the promise resolves (progressive — free metadata is already in state per AD-5). Unit B honors "no partial update" literally and renders nothing until the union arrives (atomic — blank pane for ~100 ms per image click). **Same user action, two visible behaviors:** a metadata block that grows, versus a pane that blanks and repaints. Both cite the same sentence.

### Proposed **AD-13 — Deep detail is store-owned, path-stamped, and never partially applied**

- **Binds:** FR-3, FR-4, `state/appReducer.ts`, `DetailPane`, `lib/detail/`
- **Prevents:** two owners of the resolved deep-detail value, and a stale async result rendering against a newer selection.
- **Rule:** The resolved deep detail lives in the AD-6 store as `deepDetail?: { path: string; detail: DeepDetail }` — never in component `useState`; AD-6's "unobservable" exemption does not reach it. Resolution is kicked off by an effect in `App.tsx`, not inside `DetailPane` — `App.tsx`'s role in the Structural Seed expands from "owns the store, composes the three panes" to also own the deep-detail resolution effect, deliberately, because it is the only component holding both `folderSource` and `selectedPath`. The result is dispatched as `DEEP_DETAIL_RESOLVED { path, detail }` and **the reducer discards any result whose `path !== state.selectedPath`**. `FILE_SELECTED` clears `deepDetail` in the same reduction that sets `selectedPath`. "In flight" is represented by `deepDetail === undefined` for a node whose handler exists — it is not a union member; AD-7's union stays three-membered. Rendering is progressive by contract: free metadata (FILE INFO) renders synchronously from `TreeNode` on selection, and the IMAGE/EXIF sections mount when `deepDetail` arrives. No spinner, no skeleton, no blanked pane. `EXPERIENCE.md`'s "fully replaces its contents" governs *selection*, not *resolution*.

> Delete the `D->>R` / `R-->>D` legs from the selection sequence diagram and route them through the store, or the diagram keeps licensing Unit A.

---

## P2 — CRITICAL — `FileMeta` eager vs lazy: AD-3 reintroduces the exact adapter divergence AD-2 exists to prevent

**Unit A — Story "FSA adapter walks a directory handle."**
Obeys AD-3: *"The port exposes `getFile(node: TreeNode): Promise<File>`. Every byte-reading call site obtains its `File` through that method and never reaches into a node's underlying handle."* Reads this as: during the walk, do not touch `FileSystemFileHandle.getFile()` — that is the port's job and the port is for later. Emits file nodes with no size/type/lastModified, since `FileSystemFileHandle` itself exposes only `name` and `kind`.

**Unit B — Story "webkitdirectory adapter builds a tree from a FileList."**
Obeys AD-5: *"A pick walks the entire folder once and returns a fully materialized `TreeNode` tree."* Obeys the sizes-and-dates convention: *"Raw `File.size` (bytes) and `File.lastModified` (epoch ms) are what travels in state."* The fallback has actual `File` objects in hand and nothing else to do with them, so it populates `meta: { size, type, lastModified }` on every file node.

**The artifact.** Both satisfy AD-2's *"returning the same `TreeNode` shape"* — the shape has an optional `meta`, and "optional" is satisfied by both present and absent. But the *content* differs, and the absence convention turns that into a user-visible functional gap: *"A metadata field that is absent is `undefined` and its row is not rendered."*

**On Chrome (FSA, the primary path), clicking a `.txt` file renders the name and nothing else — no Size, no Type, no Last Modified. On Safari/Firefox (fallback), the same file renders all four.** FR-3 is silently broken on the path the demo will actually run, and passes on the path the PRD's open question 3 says may never be tested. This is precisely the failure mode AD-2's Prevents clause names — *"the fallback silently rots because only the primary path is ever exercised"* — inverted: the **primary** rots, and only the fallback is correct.

The fix direction is not obvious either, which is why the spine must state it. `FileSystemFileHandle.getFile()` returns a `File` whose `size`/`type`/`lastModified` are available without reading bytes, so the eager walk *can* populate `meta` — but it costs one `await` per file, and AD-5 explicitly puts the whole walk on the critical path with no loading state. A third builder, reading AD-3's "byte access" framing plus the deferred perf note, splits the difference and fetches `meta` lazily in the detail pane, adding a second async path with its own stale-result race (P1 again, for free metadata this time).

### Proposed **AD-14 — Every file node carries complete `FileMeta` at pick time**

- **Binds:** FR-3, both adapters, `lib/types.ts`, `DetailPane`
- **Prevents:** the two adapters yielding structurally identical but informationally unequal trees, so FR-3 works on one browser and not the other.
- **Rule:** `FileMeta = { size: number; type: string | undefined; lastModified: number }` is **required, not optional**, on every file node and is fully populated during the AD-5 walk. The FSA adapter calls `handle.getFile()` once per file entry during enumeration to read these three fields — this is metadata access, not byte access, and is explicitly permitted despite AD-3; AD-3 governs *byte reads* (`arrayBuffer()`, `slice()`, decoding). No `FileMeta` field is ever fetched lazily at render time. `File.type === ''` normalizes to `undefined` at the adapter boundary so the absence convention applies uniformly and no builder invents `"unknown"` or `"application/octet-stream"`.
- **Amend AD-3's Rule** to read: *"The port exposes `getFile(node)` … Every **byte**-reading call site obtains its `File` through that method. Metadata-only reads during enumeration are the adapters' own business and are covered by AD-14."*

---

## P3 — CRITICAL — "a non-empty `exif` map" is undefined, and the natural reading kills the demo's climax

**Unit A — Story "Image handler extracts dimensions and EXIF."**
Obeys AD-7: *"An image with no EXIF tags is `status: 'ok'` with an empty `exif` map — not `'unreadable'`."* Obeys AD-9: *"Parsing runs on the main thread via `exifreader`."* Writes the obvious thing:

```ts
const tags = await ExifReader.load(file);          // exifreader 4.44.1, default options
return { status: 'ok', dimensions, exif: tags };
```

**Unit B — Story "EXIF block renders present fields."**
Obeys AD-7: *"The EXIF block renders only for `'ok'` with a non-empty map."* Obeys `EXPERIENCE.md`: *"Each present field (camera make/model, date taken, GPS) gets its own metadata row."* Obeys `DESIGN.md`: *"appears only for image files with at least one EXIF field present."* Writes `if (Object.keys(detail.exif).length > 0) render(<ExifBlock/>)` and maps every entry to a `MetadataRow`.

**The artifact.** Verified against exifreader 4.44.1's own type definitions (`exif-reader.d.ts`): the default, non-`expanded` return object merges several tag *groups* into one flat map. `FileTags` for JPEG carries `'FileType'`, `'Image Width'`, `'Image Height'`, `'Bits Per Sample'`, `'Color Components'`, `'Subsampling'`; `PngFileTags` carries `'Image Width'`, `'Image Height'`, `'Bit Depth'`, `'Color Type'`, `'Compression'`, `'Filter'`, `'Interlace'`. **None of these require an EXIF IFD.** A screenshot PNG — the most likely file in a demo folder — therefore yields a *non-empty* map containing zero camera metadata.

Composed, Unit A + Unit B render, for a plain screenshot:

```
EXIF
  FileType          PNG
  Bit Depth         8
  Color Type        RGB with Alpha
  Compression       Deflate/Inflate
  Interlace         Noninterlaced
```

That is the direct negation of the PRD's FR-4 consequence (*"absent EXIF data degrades gracefully — fields simply omitted"*), of `EXPERIENCE.md`'s *"EXIF block silently omitted … the demo continues without a visible hiccup,"* and of `DESIGN.md`'s Don't (*"Render an empty 'No EXIF data' panel"* — this is worse: a full panel of noise). AD-7's Prevents clause anticipated builders disagreeing about *failures*; it did not anticipate them disagreeing about *membership*.

Two further compounding splits at the same seam, both AD-7-compliant:
- **Shape.** `ExifReader.load(buf)` returns a flat merged map; `ExifReader.load(buf, {expanded: true})` returns `{file, exif, iptc, xmp, gps, …}` groups. Unit A picking `expanded` and Unit B iterating a flat map produce `Object.keys(exif)` of `['file','exif','gps']` — a "non-empty map" that renders three rows reading `[object Object]`.
- **Value.** Every tag is `{ value, description }` (plus `id`, and `computed` under `{computed: true}`). Unit A storing `tag.value` and Unit B rendering it directly puts raw byte arrays and unparsed rationals on screen; storing `tag.description` yields the human string. The sizes-and-dates convention says *"Never store a pre-formatted string"* — which a builder will read as a mandate for `tag.value`, making the bad outcome the *compliant* one.

### Proposed **AD-15 — The `exif` map is an explicit allowlist of camera fields, pre-stringified**

- **Binds:** FR-4, `lib/detail/imageDetail.ts`, `ExifBlock`
- **Prevents:** file-level and container tags counting as "EXIF fields," turning the graceful-degradation path into a panel of PNG chunk trivia at the demo's climax.
- **Rule:** `exif` is `Record<string, string>` built by an **allowlist**, not by passing exifreader's output through. `exifreader` is called as `ExifReader.load(file, { expanded: true })` and only the `exif` and `gps` groups are consulted — the `iptc`, `xmp`, `icc`, `Thumbnail`, and `MakerNote` groups are never members. The `file` group is excluded from the `exif` map but is **the mandated source for `dimensions`** (AD-21) — it is read, it is just never rendered as an EXIF row. The v1 allowlist, in render order, is exactly: `Make`, `Model`, `DateTimeOriginal`, `GPSLatitude`, `GPSLongitude`. Each member's value is the tag's `.description` string, taken verbatim; a tag absent from the parse is absent from the map (never `''`, never `'unknown'`, per the absence convention). The sizes-and-dates convention's "never store a pre-formatted string" governs `size` and `lastModified` only and is explicitly **not** applied to EXIF tags, which have no app-side formatter. `Object.keys(exif).length > 0` is therefore a faithful test of "this image carries camera metadata," and AD-7's render condition is well-defined. Adding a field to the allowlist is a one-line change and needs no new AD.

---

## P4 — HIGH — the deep-detail handler signature will not unify

**Unit A — Story "Deep-detail registry."**
Obeys AD-8: *"The detail pane asks one registry … for the handler that applies to a node, rather than branching on file type at the render site."* Obeys AD-3 by doing the `getFile` once, centrally, so no handler ever touches the port:

```ts
// lib/detail/registry.ts  (Unit A)
export type DeepDetailHandler = (file: File) => Promise<DeepDetail>;
export function resolveHandler(node: TreeNode): DeepDetailHandler | undefined
```

**Unit B — Story "Image deep-detail handler."**
Obeys AD-3: *"Every byte-reading call site obtains its `File` through that method."* Obeys the spine's own Structural Seed, which draws `IMG --> PORT` — the **image handler** points at the FolderSource port, not the registry and not the detail pane:

```ts
// lib/detail/imageDetail.ts  (Unit B)
export const imageDetail = async (node: TreeNode, source: FolderSource): Promise<DeepDetail>
```

**The artifact.** A type that will not unify, at the exact seam AD-8 exists to standardize. `registry.ts` types its map as `Record<string, (file: File) => Promise<DeepDetail>>`; `imageDetail.ts` exports a two-arity function taking a node and a port. Under AD-1's mandatory `strict`, registering `imageDetail` in Unit A's map is a compile error, and there is no adapter that both stories can be said to have skipped — each has implemented its side completely and correctly. The Structural Seed's `IMG --> PORT` arrow actively points at Unit B while AD-8's prose points at Unit A.

Downstream consequence, if Unit B wins: `imageDetail` now needs a `FolderSource`, which lives in the store (AD-6 lists `folderSource` as state) — so `src/lib/detail/` acquires a dependency that only `src/state/` can supply, and a builder threading it through will be tempted to import from `src/state/`, violating the layer table's *"No arrow ever points back up: `src/lib` never imports React or `src/state`."*

### Proposed **AD-16 — Handlers take a `File`; the registry is a pure lookup; `getFile` is called once at the App root**

- **Binds:** FR-4, `lib/detail/registry.ts`, `lib/detail/imageDetail.ts`, `App.tsx`
- **Prevents:** two incompatible handler arities at the one seam AD-8 exists to standardize, and `src/lib/detail/` acquiring a dependency on the port that only `src/state/` can inject.
- **Rule:** `type DeepDetailHandler = (file: File) => Promise<DeepDetail>` — one arity, forever; a handler never sees a `TreeNode` and never sees a `FolderSource`. `registry.ts` exports one pure, synchronous function `resolveHandler(node: TreeNode): DeepDetailHandler | undefined` that performs no I/O. The single `getFile` call site for deep detail is the AD-13 resolution effect at the App root, which owns the `FolderSource` from the store and passes the resulting `File` to the handler. Redraw the Structural Seed's `IMG --> PORT` arrow as `STORE --> PORT`.

---

## P5 — HIGH — `getFile` failure: AD-3's signature contradicts the Errors convention, and produces `'unreadable'` silence or a red toolbar error for the same click

**Unit A — Story "FSA adapter implements `getFile`."**
Obeys AD-3 exactly: *"The port exposes `getFile(node: TreeNode): Promise<File>`."* `Promise<File>` has no failure channel, so a lapsed FSA permission (`handle.queryPermission()` returning `'prompt'`, `requestPermission()` returning `'denied'`, or the file having been moved since the pick) can only be signalled by rejecting with the browser's `DOMException`. Unit A lets it reject.

**Unit B(i) — Story "Image handler."**
Obeys AD-7: *"Deep-detail extraction resolves to … and rejects for nothing the app can foresee"* and *"`'unreadable'` renders the same as `'not-applicable'` (nothing)."* Wraps the call in `try/catch`, returns `{status:'unreadable'}`. **Behavior: the user clicks an image and absolutely nothing happens — no dimensions, no EXIF, no message.**

**Unit B(ii) — Story "Error surfacing."**
Obeys the Errors convention: *"The one user-visible error is a denied folder-read permission, surfaced as `pickerStatus: 'denied'` and rendered as the single inline destructive-colored message near the picker button."* A `NotAllowedError` from `getFile` **is** a denied folder-read permission by any plain reading. Dispatches `PICKER_FAILED`. **Behavior: clicking an image paints "Couldn't access that folder — try again." in `{colors.destructive}` next to a picker button the user hasn't touched in five minutes.**

**The artifact.** Two code paths, same user action (click an image whose FSA permission has lapsed), opposite outcomes: total silence versus a red error attached to an unrelated control. And underneath both, a direct contradiction inside the spine: the Errors convention says *"Nothing in `src/lib/` throws for a foreseeable condition — it returns a typed result (AD-7)"*, while `src/lib/sources/` is under `src/lib/` and AD-3 types `getFile` as `Promise<File>`, which **cannot** return a typed result. A permission lapse on the FSA path is textbook foreseeable. AD-3 and the Errors convention cannot both be obeyed.

### Proposed **AD-17 — `getFile` returns a typed result; `pickerStatus: 'denied'` is pick-time only**

- **Binds:** FR-4, both adapters, `lib/detail/`, `state/appReducer.ts`, the Errors convention
- **Prevents:** the same failed byte read surfacing as silent nothing in one story and a destructive toolbar message in another, and AD-3's signature contradicting the "nothing in `src/lib/` throws" convention.
- **Rule:** The port signature becomes `getFile(node: TreeNode): Promise<File | undefined>` — it resolves `undefined` for every foreseeable failure (permission lapsed or re-prompt declined, entry moved or deleted since the pick, read aborted) and never rejects. A handler receiving `undefined`… does not receive it: the AD-13 resolution effect, on `undefined`, dispatches `DEEP_DETAIL_RESOLVED { path, detail: { status: 'unreadable' } }` and the handler is never invoked. `'unreadable'` renders as nothing, per AD-7.
- **Amend the Errors convention** to read: *"The one user-visible error is a folder-read permission denied **at pick time**, surfaced as `pickerStatus: 'denied'` … A failure to read an individual file's bytes after a successful pick is **never** `pickerStatus: 'denied'` and never surfaces destructive color; it is AD-7's `'unreadable'`."*

---

## P6 — HIGH — `TreeNode` has no mandated discriminant, so an empty folder becomes a file

**Unit A — Story "Types and FSA walk."**
Obeys AD-4: *"Every `TreeNode` carries `path: string` … The root node's path is `""`."* Obeys AD-5's "fully materialized." Writes the minimal shape the ADs demand and discriminates structurally:

```ts
type TreeNode = { path: string; name: string; children?: TreeNode[] };
const isFolder = (n: TreeNode) => n.children !== undefined;
```

**Unit B — Story "Tree row rendering."**
Obeys AD-10: *"`role="treeitem"` per row, `aria-expanded` on folder rows, `aria-selected` on the selected file row."* Obeys the ER diagram's `TREE_NODE ||--o| FILE_META`. Writes an explicit discriminated union:

```ts
type TreeNode =
  | { kind: 'folder'; path: string; name: string; children: TreeNode[] }
  | { kind: 'file';   path: string; name: string; meta: FileMeta };
```

**The artifact.** Two `TreeNode` types in `lib/types.ts` — the canonical won't-unify case, in the file the spine names as the shared contract. `TreeRow` written against Unit B reads `node.kind` and crashes on Unit A's nodes; `SidebarTree` written against Unit A reads `node.children.length` and crashes on Unit B's file nodes. Both units cite AD-4 (which fixes only `path`) and AD-2 (which says "the same `TreeNode` shape" without ever defining it).

**The concrete user-visible bug even if one shape wins.** Under Unit A's structural discriminant, an **empty folder** must be either `children: []` (indistinguishable from... nothing — fine) or, if a walk builder emits `children: undefined` for a zero-entry directory as a micro-optimization, indistinguishable from a *file*. It then renders with `{colors.icon-file}` gray, no disclosure triangle, no `aria-expanded` — breaking AD-10 — and clicking it dispatches `FILE_SELECTED`, putting a folder in the detail pane with no size, type, or date. `EXPERIENCE.md` specifies a "Folder picked, zero entries" state; nothing in the spine guarantees a zero-entry *sub*folder stays a folder.

**Compounding — the unreadable subdirectory mid-walk.** AD-5 says *"A pick walks the entire folder once and returns a fully materialized `TreeNode` tree"* and says nothing about a directory that throws mid-walk (a macOS `.Trash`, a permission-scoped subfolder, a symlink the browser refuses). Unit A lets it propagate: one bad subfolder aborts the whole pick and the user gets `pickerStatus: 'denied'` for a folder that is 99% readable. Unit B catches and emits `children: []`: the unreadable folder is silently indistinguishable from an empty one. Both obey AD-5's letter and the Errors convention. Neither is told about symlink cycles, and the Deferred section explicitly declines a depth limit — so a cyclic symlink is an unbounded walk with no loading state, which is a hung tab, not an error.

### Proposed **AD-18 — `TreeNode` is a closed discriminated union on `kind`, and the walk never aborts**

- **Binds:** FR-2, FR-3, `lib/types.ts`, both adapters, `SidebarTree`, `TreeRow`
- **Prevents:** two structurally different `TreeNode` types in the one file both units must share, and an empty or unreadable folder degrading into a file row with no `aria-expanded`.
- **Rule:** `lib/types.ts` declares exactly:
  ```ts
  export type TreeNode =
    | { kind: 'folder'; path: string; name: string; children: TreeNode[]; unreadable?: true }
    | { kind: 'file';   path: string; name: string; meta: FileMeta };
  ```
  `kind` is the **only** permitted folder/file test — never `children`, never presence of `meta`, never the extension. `children` is always an array on a folder and is `[]` for an empty folder; it is structurally absent on a file. A directory that throws during enumeration yields `{ kind:'folder', children: [], unreadable: true }` and the walk continues — **a pick never fails because of one unreadable subdirectory**; only a denial on the picked root itself sets `pickerStatus: 'denied'`. An `unreadable` folder renders as a normal collapsed folder row with `aria-expanded="false"` and no special affordance (no error copy — `DESIGN.md` reserves `{colors.destructive}` for the one pick-time error). The walk tracks visited directories and does not re-descend one, so a symlink cycle terminates.

---

## P7 — HIGH — `focusedPath` has no owner, and the keyboard dies after a re-pick

**Unit A — Story "ARIA treeview keyboard navigation."**
Obeys AD-10: *"The tree is a single tab stop with roving `tabindex`; `↑ ↓ → ←` and `Enter`/`Space` behave per `EXPERIENCE.md`."* A roving `tabindex` requires a focused row, which AD-6's enumerated state list does not contain. Reads AD-6's exemption — *"Purely local, unobservable UI state (e.g. a scroll position) is exempt"* — and, since only the tree cares about the focused row, keeps `const [focusedPath, setFocusedPath] = useState('')` inside `SidebarTree`.

**Unit B — Story "Folder re-pick clears prior state."**
Obeys AD-6's Prevents clause: *"the tree keeping local expansion state while the toolbar and detail pane read a different copy, so re-picking a folder clears one and not the others."* Writes a `FOLDER_PICKED` reduction that resets `rootNode`, `expandedPaths`, and `selectedPath` — everything AD-6 enumerates — and cannot reset what it cannot see.

**The artifact.** Two code paths for one user action, "pick a second folder." After `FOLDER_PICKED`, `SidebarTree`'s `focusedPath` still holds `photos/trip/img.jpg` from the previous tree. No row in the new tree matches, so **no row gets `tabIndex={0}`** — the tree has zero tab stops. `Tab` skips straight from the toolbar button past the tree to the detail pane, and the arrow keys are unreachable. That is a total failure of `EXPERIENCE.md`'s Accessibility Floor (*"no mouse-only path to any state"*) and of AD-10's own Prevents clause, reached by two stories that each followed AD-6 and AD-10 to the letter.

`focusedPath` is also plainly *observable* by more than one component — `SidebarTree` computes which row is the tab stop and each `TreeRow` renders that decision — so AD-6's exemption arguably never applied. But AD-6's enumerated list is exhaustive-looking and omits it, which is what licenses Unit A.

**Adjacent, same seam.** `EXPERIENCE.md` says `Enter`/`Space` *"selects a focused file row"* and is silent on a focused **folder** row. Unit A follows the WAI-ARIA Treeview convention AD-10 invokes and toggles the folder (matching the mouse behavior `EXPERIENCE.md` does define). Unit B follows the sentence literally and makes it a no-op. Same key, same row, two behaviors — and under Unit B, a keyboard-only user can still expand with `→`, so the bug is invisible in casual testing but breaks parity with the mouse path.

### Proposed **AD-19 — `focusedPath` is store state and is reset by every action that replaces the tree**

- **Binds:** FR-2, FR-3, AD-6, AD-10, `SidebarTree`, `TreeRow`, `state/appReducer.ts`
- **Prevents:** the roving `tabindex` pointing at a path that no longer exists after a re-pick, leaving the tree with zero tab stops and no keyboard path.
- **Rule:** Extend AD-6's enumerated store state to `folderSource`, `rootNode`, `expandedPaths`, `selectedPath`, **`focusedPath`**, `pickerStatus`, `usingFallback`. `focusedPath` is the single source of the roving `tabindex`; exactly one rendered row has `tabIndex={0}` at all times. `FOLDER_PICKED` sets `focusedPath` to the first visible row of the new tree (never `''`, never a stale path) in the same reduction that resets `rootNode`, `expandedPaths`, and `selectedPath`. A collapse that hides the focused row moves `focusedPath` to the collapsing ancestor. `Enter`/`Space` on a focused **folder** row toggles expansion — identical to a click, per `EXPERIENCE.md`'s tree-row rule — and on a focused **file** row selects it; `EXPERIENCE.md`'s Interaction Primitives sentence is read as incomplete, not as forbidding the folder case.

---

## P8 — HIGH — `pickerStatus` has no domain, and a re-pick mid-walk can restore the old tree

**Unit A — Story "Folder picker button and picker status."**
Obeys AD-6 (`pickerStatus` is store state) and the Errors convention (which names exactly one value, `'denied'`). Obeys `EXPERIENCE.md`'s folder-picker rule: *"Disabled/no-op while a picker dialog is already open"* — which requires an in-flight value. Writes `type PickerStatus = 'idle' | 'picking' | 'ready' | 'denied'`.

**Unit B — Story "Reducer and app state."**
Obeys the same AD-6 and the same Errors convention, and derives "has a folder" from `rootNode !== undefined` rather than duplicating it in a status. Writes `type PickerStatus = 'idle' | 'denied'`.

**The artifact.** Two incompatible unions for one field named in AD-6, in `state/appReducer.ts` — a shared file both would edit differently. Under `strict`, a `Toolbar` written against Unit A's `'picking'` fails to compile against Unit B's union, and `switch` exhaustiveness checks break in both directions.

**The behavioral half, which is worse.** `EXPERIENCE.md` gives two rules that pull opposite ways and the spine adjudicates neither:
- *"New pick fully replaces the sidebar tree and clears the detail pane back to its no-selection empty state"* → Unit A clears `rootNode` when the picker opens.
- *"[ASSUMPTION] … if a very large folder makes the read perceptibly slow, degrade to leaving the previous tree visible until the new one is ready rather than blanking the sidebar"* → Unit B keeps the old tree until the walk resolves.

So for one user action — "Choose a Different Folder" on a large directory — one build blanks the sidebar for two seconds and the other shows the previous folder's tree under the *new* folder's toolbar name. And neither is told to guard the race: AD-5 puts the entire walk in one un-cancellable promise, so a user who picks folder X, waits, then picks folder Y, gets whichever walk finishes last. If X's walk is slower, **`FOLDER_PICKED(X)` lands after `FOLDER_PICKED(Y)` and the app displays X's tree beneath Y's name** — the P1 stale-result bug, at the tree level.

### Proposed **AD-20 — `pickerStatus` is a closed union, and picks are serialized by a monotonic token**

- **Binds:** FR-1, FR-2, `state/appReducer.ts`, `Toolbar`, `pickFolder.ts`
- **Prevents:** two incompatible `PickerStatus` unions in the shared reducer file, and a slower earlier walk overwriting a newer pick.
- **Rule:** `type PickerStatus = 'idle' | 'picking' | 'ready' | 'denied'`, declared once in `state/appReducer.ts`; `'cancelled'` is not a member (a cancelled picker returns to the prior status and changes nothing else, per `EXPERIENCE.md`). The store holds a monotonically increasing `pickToken: number`; `PICK_STARTED` increments it and sets `pickerStatus: 'picking'`, and **`FOLDER_PICKED { token, root, usingFallback }` is ignored unless `token === state.pickToken`** — same for `PICKER_FAILED`. `rootNode`, `expandedPaths`, `selectedPath`, `focusedPath`, and `deepDetail` are replaced **atomically on `FOLDER_PICKED`, never on `PICK_STARTED`**: the previous tree stays visible and interactive while the new walk runs, resolving `EXPERIENCE.md`'s two rules in favor of the degrade-gracefully one. The picker button is disabled while `pickerStatus === 'picking'`.

---

## P9 — HIGH — two sources for `dimensions`, two supported-type lists, and a union member that cannot be absent

**Unit A — Story "Image handler."** Obeys AD-9: *"Parsing runs on the main thread via `exifreader`; no Web Worker, no `OffscreenCanvas`, no `postMessage` plumbing."* Takes dimensions from the same `exifreader` parse (`FileTags['Image Width']` / `PngFileTags['Image Width']`) — one read, one library, no object URLs, matching the Deferred section's stated aversion to *"object-URL lifecycle management the spine deliberately avoids."*

**Unit B — Story "Image handler."** Obeys AD-9 equally: `createImageBitmap(file)` is on the main thread, is not a worker, is not `OffscreenCanvas`, and sends no messages. Reads `.width`/`.height` from the decoded bitmap — the more obviously correct source for "pixel dimensions."

**The artifact.** Two code paths, different values for the same file, in two ways:
1. **Orientation.** A JPEG shot in portrait with `Orientation: 6` reports `Image Width: 4032, Image Height: 3024` in the file tags (the *encoded* dimensions) while `createImageBitmap` in current browsers applies EXIF orientation and reports `3024 × 4032`. **The demo's climax file shows transposed dimensions depending on which story shipped.**
2. **Coverage.** Unit A covers whatever containers `exifreader` parses; Unit B covers whatever the browser can decode. They differ on the edges (SVG, some AVIF/JPEG-XL), so an image the AD-8 registry routes to the handler may be one the handler cannot measure.

And when it cannot: AD-7's `'ok'` member is `{ status: 'ok', dimensions, exif }` with `dimensions` **non-optional**. There is no legal value for "this is an image, EXIF parsed, dimensions unavailable." A builder must either lie (`{width: 0, height: 0}` → the detail pane renders "0 × 0"), or return `'unreadable'` (→ the whole IMAGE section vanishes for a perfectly good image), or widen the union unilaterally. All three are different, all three are AD-7-adjacent.

### Proposed **AD-21 — Dimensions come from `exifreader`'s file tags, encoded, for one declared type list**

- **Binds:** FR-4, `lib/detail/imageDetail.ts`, `lib/fileKind.ts`, AD-7
- **Prevents:** two dimension sources disagreeing on EXIF-rotated JPEGs, and an image the registry accepts that the handler cannot measure.
- **Rule:** `dimensions` is read from the **same** `ExifReader.load` result as the EXIF map — one parse, one library, no `createImageBitmap`, no `new Image()`, no object URLs (which is also what keeps the Deferred "no thumbnails" decision honest). Values are the encoded pixel dimensions; EXIF `Orientation` is **not** applied and is not displayed. `DeepDetail`'s `'ok'` member becomes `{ status: 'ok'; dimensions?: { width: number; height: number }; exif: Record<string,string> }` — `dimensions` optional, and when absent the IMAGE section's Width/Height rows are simply not rendered per the absence convention, while the EXIF block still renders if the map is non-empty. `0` is never a legal dimension.

---

## P10 — MED-HIGH — the two adapters agree on shape and disagree on content: order, empty folders, dotfiles, root segment

Four sub-divergences at one seam. In each, **Unit A = the FSA adapter story, Unit B = the webkitdirectory adapter story**, and both obey AD-2 (*"implement a single `FolderSource` interface returning the same `TreeNode` shape"*) and AD-5. AD-2 constrains the *shape*; nothing constrains the *contents*.

1. **Sibling order.** FSA's `directoryHandle.values()` yields in filesystem order; a `FileList` from `webkitdirectory` yields in another. Unit A sorts folders-first-then-`localeCompare` (Finder-like — `DESIGN.md` says *"how would Finder do this"*); Unit B preserves iteration order. **The same folder renders in two different orders in two browsers**, and since AD-10's `↑`/`↓` walk the *visible row order*, keyboard navigation differs too. Even if both sort, `a.localeCompare(b)` vs `a < b` puts `img10.jpg` before or after `img9.jpg`, and `Ä` before or after `Z`.
2. **Empty folders are invisible to the fallback.** A `FileList` contains only *files*; an empty subdirectory contributes no entry and therefore cannot exist in a tree synthesized from `webkitRelativePath`. Unit A renders it; Unit B structurally cannot. The trees differ in node count for the same folder, and `EXPERIENCE.md`'s "Folder picked, zero entries" state is unreachable on the fallback path — the pick simply yields nothing to distinguish from a cancel.
3. **Dotfiles.** Nothing anywhere says whether `.git`, `.DS_Store`, `.venv` are included. Unit A filters them (Finder-like); Unit B includes them. `.DS_Store` in every folder of the demo directory is a live-demo embarrassment, and a `.git` tree can dominate the row count and make AD-5's eager walk visibly stall — reaching the perf cliff the Deferred section hoped to avoid.
4. **The root segment.** `webkitRelativePath` is `"MyFolder/sub/a.jpg"` — the picked folder's own name is the first segment. AD-4 says paths are *"relative to the picked root, with no leading slash"* and *"The root node's path is `""`."* Unit B must strip that first segment to comply; if it does, the folder's name is discarded and the toolbar has nothing to display (`EXPERIENCE.md`: *"the toolbar's folder-name label updates"*). If it doesn't, every path is prefixed and `rootNode.path` is `"MyFolder"`, silently violating AD-4 in a way that only shows up when comparing across browsers.

### Proposed **AD-22 — Adapters produce byte-identical trees: sort, filter, root naming, and the fallback's declared blind spot**

- **Binds:** FR-1, FR-2, both adapters, `SidebarTree`
- **Prevents:** two adapters satisfying "the same `TreeNode` shape" while producing different row orders, different node counts, and different paths for the same folder.
- **Rule:** Adapters are responsible for ordering; the tree never sorts. Siblings are ordered **folders before files, then by `name.localeCompare(other, undefined, { numeric: true, sensitivity: 'base' })`** — applied identically by both adapters. Entries whose `name` begins with `.` are **excluded** from the tree by both adapters. `rootNode` carries `path: ""` and `name` set to the picked folder's own name — from `directoryHandle.name` (FSA) or from the first segment of `webkitRelativePath`, which is then stripped from every descendant path so AD-4 holds on both paths. `rootNode` is **not rendered as a tree row**: its children are the level-1 `treeitem`s (`aria-level="1"`), and its `name` is the toolbar label. The `webkitdirectory` adapter cannot observe empty subdirectories — this is a declared, accepted divergence of the fallback path, not a bug to work around, and no feature may depend on empty folders being present.

---

## P11 — MED-HIGH — "is this an image?" has two owners, and the tree's green icon promises what the pane won't deliver

**Unit A — Story "Tree row icons."** Obeys AD-11 and `DESIGN.md`: file rows *"show a file or image icon (`{colors.icon-file}` / `{colors.icon-image}`)"*, and `EXPERIENCE.md`'s a11y floor requires the icon carry the accessible name *"Image file."* Uses `lib/fileKind.ts` — the Structural Seed describes it as *"MIME + extension classification (folder/image/file)"* — and, being generous, classes `image/*` plus `.heic`, `.tiff`, `.svg` as images.

**Unit B — Story "Deep-detail registry."** Obeys AD-8: *"keyed on MIME type with an extension allowlist fallback."* Obeys FR-4's *"jpg/png at minimum."* Registers `image/jpeg` and `image/png` with a `.jpg/.jpeg/.png` extension fallback.

**The artifact.** Two owners of one predicate, in two files. A `.heic` from an iPhone gets the green `{colors.icon-image}` icon and the accessible name "Image file" in the tree, and then a detail pane with **no IMAGE section at all** — the icon makes a promise the registry declines. Worse for `.svg`: if a third builder aligns the registry *to* `fileKind` (the natural "single source of truth" instinct), `imageDetail` hands an SVG to `exifreader`, which finds no parseable container, and the user gets `'unreadable'` → silence, per AD-7 → indistinguishable from a `.txt` file wearing an image icon.

Compounding: `File.type` is `''` for many extensions and differs between the FSA and fallback paths in some browsers, so a MIME-first classifier gives different icons on different browsers for the same file — again inside AD-2's blast radius.

### Proposed **AD-23 — One classifier, one image list, consumed by both the tree and the registry**

- **Binds:** FR-2, FR-4, `lib/fileKind.ts`, `TreeRow`, `lib/detail/registry.ts`
- **Prevents:** the tree's image icon and the registry's handler lookup disagreeing about which files are images.
- **Rule:** `lib/fileKind.ts` exports the single predicate `fileKind(node): 'folder' | 'image' | 'file'`. **Both** `TreeRow`'s icon choice and `registry.resolveHandler`'s dispatch derive from it — neither re-derives from `meta.type` or the extension. The v1 image set is exactly `image/jpeg` and `image/png` by MIME, with `.jpg` / `.jpeg` / `.png` as the extension fallback when `meta.type` is `undefined`; nothing else is an image in v1, including `.heic`, `.tiff`, `.gif`, `.webp`, and `.svg` — they take `{colors.icon-file}` and the accessible name "File." Widening the set is a one-line change in one file that automatically moves the icon and the handler together.

---

## P12 — MED — `styles/tokens.css` is one file two stories will write in two schemes

**Unit A — Story "Toolbar and picker button."** Obeys AD-11: *"`DESIGN.md`'s `colors`, `typography`, `spacing`, and `rounded` blocks are transcribed once into `:root` custom properties in a single stylesheet and consumed only as `var(--token)`."* Transcribes what it needs, flattening `DESIGN.md`'s aliases to literals because `{spacing.5}` is not CSS:

```css
:root { --color-surface-toolbar:#F6F6F8; --radius-sm:4px; --detail-pane-padding:24px; }
```

**Unit B — Story "Detail pane and EXIF block."** Obeys the same sentence, transcribes the same blocks, and preserves `DESIGN.md`'s alias chains because `DESIGN.md` expresses them as references (`detail-pane-padding: '{spacing.5}'`, `exif-block.background: '{colors.surface-sidebar}'`):

```css
:root { --surface-toolbar:#F6F6F8; --rounded-sm:4px; --spacing-5:24px; --detail-pane-padding:var(--spacing-5); }
```

**The artifact.** A shared file two units edit differently — the same values under two naming schemes, in one `:root`. The second story to land either rewrites the first's declarations (and every `var()` reference in `app.css`, silently breaking any it misses — an undefined custom property is not an error, it just renders unstyled) or appends its own scheme, leaving `tokens.css` with two names for `#F6F6F8` and no way for a third builder to know which is canonical. AD-11's Prevents clause targets *"two builders each eyeballing 'Finder gray'"* — but they don't have to eyeball anything to diverge; transcription alone is enough.

**Adjacent, licensed by `DESIGN.md` itself.** `{components.metadata-row}` says the value is *"right-aligned or stacked below (implementer's choice; consistent within the pane)."* The FILE-INFO story picks stacked; the EXIF-block story picks right-aligned. Each is internally consistent; "within the pane" is violated across the story seam, and the demo's climax screen shows two metadata layouts stacked on top of each other.

### Proposed **Tighten AD-11 — one transcription pass, one naming scheme, one layout choice**

- **Replace** AD-11's Rule sentence 1 with: *"`DESIGN.md`'s `colors`, `typography`, `spacing`, and `rounded` blocks are transcribed **in full, in one pass, as the first styling task**, into `:root` custom properties in `styles/tokens.css`. The name of a token is its `DESIGN.md` path with dots replaced by hyphens and the block name kept as the prefix — `{colors.surface-app}` → `--colors-surface-app`, `{spacing.5}` → `--spacing-5`, `{rounded.md}` → `--rounded-md`. `DESIGN.md`'s `components.*` block is **not** transcribed as tokens; component styles live in `app.css` and reference the four primitive blocks directly. An alias in `DESIGN.md` (`{spacing.5}`) becomes a `var()` reference, never a flattened literal. No story adds, renames, or removes a token."*
- **Add:** *"Where `DESIGN.md` offers implementer's choice, the spine chooses once: `{components.metadata-row}` renders **label above, value below (stacked)**, in every section of the detail pane."*

---

## P13 — MED — arrow-key navigation gets two implementations of "the next visible row"

**Unit A — Story "Keyboard navigation."** Obeys AD-6 (*"changes only by dispatching a named action"*) and the actions convention (`SCREAMING_SNAKE`, subject-first). Dispatches `FOCUS_MOVED { direction: 'down' }` and lets the reducer walk `rootNode` + `expandedPaths` to compute the next visible path — keeping the logic out of the presentational component, as AD-6 demands.

**Unit B — Story "Keyboard navigation."** Obeys the same ADs and the layer table (`src/state/` may import `src/lib/`, `src/components/` may import both). Computes the next path in `SidebarTree` from the flattened visible-row list it *already built to render*, and dispatches `FOCUS_SET { path }`.

**The artifact.** Two implementations of one traversal — the component's render flattening and the reducer's traversal — which must agree exactly on AD-22's sort order, on whether an `unreadable` folder can be entered, on `→` over an expanded folder with zero children, and on `↓` at the last visible row. They will not stay in agreement, and the disagreement shows up as focus jumping to a row that is not the one visually below the cursor. The spine's Prevents clauses for AD-6 and AD-10 don't reach this.

### Proposed **Tighten AD-6 — actions are facts, not commands**

- **Append to AD-6's Rule:** *"Reducer actions carry resolved facts, never directives requiring the reducer to traverse the tree. The reducer reads `rootNode` only to validate a path, never to compute one. Keyboard navigation is computed in `SidebarTree` from the flattened visible-row list it already renders, and dispatches `FOCUS_SET { path }` / `NODE_TOGGLED { path }` / `FILE_SELECTED { path }` — there is no `FOCUS_MOVED`, and no action names a direction."*

---

## P14 — LOW-MED — `src/lib` vs `src/state`: where node lookup lives

The layer table permits `src/state/` → `src/lib/` and forbids the reverse, but assigns no owner to the pure helpers both need: `findNode(root, path)`, `flattenVisible(root, expandedPaths)`, `firstVisiblePath(root)`. One story puts them in a new `lib/tree.ts` (pure, framework-free — clearly core logic); another puts them in `state/selectors.ts` beside the reducer (they only exist to serve state). Both comply. The artifact is duplicate implementations that drift on the empty-tree and root-node cases, plus a `lib/tree.ts` that appears in the Structural Seed's file list in one build and not the other.

**Proposed: tighten the layer table** — add a row or a sentence: *"Pure functions over `TreeNode` (lookup, flattening, ordering) live in `src/lib/tree.ts` and are imported by both `src/state/` and `src/components/`. `src/state/` contains the reducer and its types only — no `selectors.ts`, no tree traversal."* Add `lib/tree.ts` to the Structural Seed.

---

## P15 — LOW-MED — `File.type === ''` renders a Type row in one build and not the other

The absence convention says *"A metadata field that is absent is `undefined` and its row is not rendered. Never `null`, never `""`."* But `File.type` for a `.ts`, `.md`, or extensionless file **is** `''` — the browser gives an empty string, not `undefined`. One story normalizes at the adapter boundary (no Type row); another passes it through and the pane renders a Type label with an empty value, which the convention explicitly forbids but which no AD catches; a third substitutes `application/octet-stream`. Three builds, three detail panes for the same `.ts` file.

**Proposed: covered by AD-14's normalization clause** (`File.type === '' → undefined` at the adapter boundary). If AD-14 is not adopted, add the same sentence to the sizes-and-dates convention.

---

## Summary table

| # | Divergence | Category | Severity | Closes with |
|---|---|---|---|---|
| P1 | `deepDetail` two owners; stale result; no `'pending'` | state with two owners + two code paths | **CRITICAL** | **AD-13** |
| P2 | `FileMeta` eager vs lazy across adapters | two code paths, FR-3 broken on FSA | **CRITICAL** | **AD-14** |
| P3 | "non-empty `exif` map" membership undefined | two code paths, demo climax | **CRITICAL** | **AD-15** |
| P4 | Handler signature `(file)` vs `(node, source)` | type won't unify | **HIGH** | **AD-16** |
| P5 | `getFile` reject vs typed; `unreadable` vs `denied` | two code paths + AD-3 ↔ Errors contradiction | **HIGH** | **AD-17** |
| P6 | `TreeNode` discriminant; empty/unreadable folder | type won't unify | **HIGH** | **AD-18** |
| P7 | `focusedPath` unowned; dead keyboard after re-pick | state with two owners | **HIGH** | **AD-19** |
| P8 | `pickerStatus` domain; re-pick mid-walk race | type won't unify + two code paths | **HIGH** | **AD-20** |
| P9 | Two dimension sources; `dimensions` non-optional | two code paths | **HIGH** | **AD-21** |
| P10 | Sort order, empty folders, dotfiles, root segment | two code paths | **MED-HIGH** | **AD-22** |
| P11 | "is this an image?" has two owners | state/logic with two owners | **MED-HIGH** | **AD-23** |
| P12 | `tokens.css` two naming schemes; metadata-row choice | shared file, two edits | **MED** | tighten **AD-11** |
| P13 | Two implementations of "next visible row" | two code paths | **MED** | tighten **AD-6** |
| P14 | `lib` vs `state` ownership of tree helpers | shared logic, no owner | **LOW-MED** | tighten layer table |
| P15 | `File.type === ''` | two code paths | **LOW-MED** | AD-14 clause |

## Internal contradictions found in the spine (independent of any pair)

1. **Sequence diagram vs ER diagram** on who owns `DeepDetail` (P1).
2. **Structural Seed's `IMG --> PORT`** vs **AD-8's** "the detail pane asks one registry" (P4).
3. **AD-3's `Promise<File>`** vs **the Errors convention's** "Nothing in `src/lib/` throws for a foreseeable condition" — `src/lib/sources/` is under `src/lib/` and a lapsed FSA permission is foreseeable (P5).
4. **AD-6's enumerated state list** omits `focusedPath`, which **AD-10's** roving `tabindex` requires (P7).
5. **`EXPERIENCE.md`'s** "New pick fully replaces the sidebar tree" vs its own "leave the previous tree visible until the new one is ready" — the spine adopts neither (P8).
6. **The sizes-and-dates convention's** "Never store a pre-formatted string" pushes builders toward `tag.value` for EXIF, which is the wrong choice and has no app-side formatter (P3).

## What the spine already gets right (do not weaken)

AD-4's path-as-identity closes the row-key/selection-key divergence cleanly and is the reason several pairs above are *only* about payload. AD-5's eager-walk decision eliminates an entire class of two-loading-stories divergence. AD-7's explicit "no EXIF tags is `ok`, not `unreadable`" sentence is exactly the right kind of AD — it is only P3 because it stops one sentence short of defining membership. AD-11's light-mode-only and AD-12's no-persistence clauses are unambiguous and need nothing. The Deferred section's practice of naming *why* something is deferred (SM-C1 for extra detail types; object-URL lifecycle for thumbnails) is what makes AD-21's "no `createImageBitmap`" defensible rather than arbitrary.
