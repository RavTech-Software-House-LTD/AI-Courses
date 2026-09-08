# Integration notes — Stories 2.1 and 2.2

Everything below is what `App.tsx` must do to finish wiring the detail pane.
Stories 2.1 and 2.2 own `src/lib/format.ts`, `src/lib/detail/*`,
`src/components/DetailPane.tsx`, `src/components/detail/*` and
`src/styles/detail.css`; they deliberately did **not** touch `App.tsx`,
`app.css`, `types.ts`, `fileKind.ts`, `appReducer.ts` or `src/lib/sources/`.

No change is required in any file other than `App.tsx`. `detail.css` is imported
by `DetailPane.tsx` itself, so `main.tsx` needs no new import.

## 1. What `DetailPane` expects

```ts
// src/components/DetailPane.tsx
export type DetailPaneProps = {
  node: TreeNode | undefined       // the selected FILE node, or undefined
  deepDetail: DeepDetail | undefined  // UNWRAPPED — not { path, detail }
}
```

- `node` is the selected **file** node itself, taken from the store's tree. A
  folder selection, no selection, and a path that no longer exists all pass
  `undefined`, and the pane renders `"Select a file to see its details."`
- `deepDetail` is `state.deepDetail?.detail` — the detail **unwrapped** from the
  store's `{ path, detail }` stamp. Pass `undefined` while nothing has resolved;
  FILE INFO still renders immediately (AD-13).
- The component is presentational: no state, no effects, no port access, no byte
  reads. It re-mounts its subtree on a path change, so a selection change fully
  replaces the pane's contents with no partial update.

## 2. The node lookup

`App.tsx` needs the `TreeNode` (not just the path) for both the pane and the
effect. It is authored, pure and synchronous, in `src/lib/detail/findNode.ts`:

```ts
import { findFileByPath } from './lib/detail/findNode'

// returns the file node, or undefined when nothing is selected,
// the path is gone, or the path names a folder
const selectedFile = findFileByPath(state.rootNode, state.selectedPath)
```

`findNodeByPath(root, path)` is also exported from the same module if a folder
node is ever needed. Do not write a second traversal.

## 3. Render

`App.tsx` keeps its cold-open empty state and hands the pane over once a folder
exists. Exact JSX for the detail region:

```tsx
<main className="detail-pane" aria-label="File details">
  {state.rootNode === undefined ? (
    <EmptyState message={COLD_OPEN_MESSAGE} />
  ) : (
    <DetailPane
      node={findFileByPath(state.rootNode, state.selectedPath)}
      deepDetail={state.deepDetail?.detail}
    />
  )}
</main>
```

- `COLD_OPEN_MESSAGE` ("Choose a folder to get started.") stays App's; the
  no-selection copy ("Select a file to see its details.") is DetailPane's. The
  two never render at the same time.
- `.detail-pane` in `app.css` needs no change. `DetailPane`'s own root (`.detail`)
  sets `flex: 1 1 auto; min-height: 0; overflow-y: auto;` and the
  `{spacing.5}` outer padding, so the pane scrolls independently of the sidebar
  whether or not `.detail-pane` keeps its own overflow rule.
- Imports to add: `DetailPane` from `./components/DetailPane`, `findFileByPath`
  from `./lib/detail/findNode`, `resolveHandler` from `./lib/detail/registry`.

## 4. The AD-13 / AD-16 resolution effect

It lives in `App.tsx` — the only component holding both `folderSource` and
`selectedPath` — and never in `DetailPane`. Drop this in as-is:

```tsx
useEffect(() => {
  const source = state.folderSource
  const node = findFileByPath(state.rootNode, state.selectedPath)
  if (source === undefined || node === undefined) {
    return
  }

  const handler = resolveHandler(node)

  // AD-8 — a non-image reads no bytes at all: getFile is never called.
  if (handler === undefined) {
    dispatch({
      type: 'DEEP_DETAIL_RESOLVED',
      path: node.path,
      detail: { status: 'not-applicable' },
    })
    return
  }

  void (async () => {
    const file = await source.getFile(node)

    // AD-17 — getFile never rejects; undefined is a foreseeable failure.
    if (file === undefined) {
      console.warn(`Could not read file for deep detail: ${node.path}`)
      dispatch({
        type: 'DEEP_DETAIL_RESOLVED',
        path: node.path,
        detail: { status: 'unreadable' },
      })
      return
    }

    const detail = await handler(file)

    // AD-7 — the one sanctioned console call, here in the effect and never in
    // a render path. It fires for an unreadable result from either source.
    if (detail.status === 'unreadable') {
      console.warn(`Could not read deep detail: ${node.path}`)
    }

    dispatch({ type: 'DEEP_DETAIL_RESOLVED', path: node.path, detail })
  })()
}, [state.folderSource, state.rootNode, state.selectedPath])
```

Notes on the shape, all load-bearing:

- **Order matters**: `resolveHandler` first, `getFile` second. A non-image must
  never cause a byte read.
- **No cancellation flag is needed.** A result that lands after the selection
  moved is discarded by the reducer, which ignores any
  `DEEP_DETAIL_RESOLVED` whose `path !== state.selectedPath` (AD-13). Adding an
  abort flag is optional and changes nothing observable.
- **Derive `node` inside the effect**, so the dependency array stays exactly
  `[state.folderSource, state.rootNode, state.selectedPath]` and the effect does
  not re-run on every render.
- `resolveHandler` is pure and synchronous, holds no `FolderSource`, and the
  handler it returns takes a `File` and nothing else (AD-16).
- Do not add a spinner, a skeleton, or a loading flag. "In flight" is
  `state.deepDetail === undefined` and renders as FILE INFO alone (AD-13).

## 5. Declared deviation (please keep)

AD-21 says `dimensions` is read from the `ExifReader.load` result's `file` group.
Verified against `exifreader` 4.44.1: for a **PNG**, `Image Width` / `Image
Height` land in the `pngFile` group and `file` carries only `FileType`; for a
JPEG they are in `file` as stated. A strict `file`-only read would make Width and
Height unrenderable for every PNG, contradicting Story 2.2's own AC ("an image
carrying no allowlisted EXIF fields … Width and Height still render"), whose
paradigm case AD-15 names as a plain PNG. `imageDetail.ts` therefore reads `file`
first and falls back to `pngFile` — still one parse, one library, no second image
read, which is the prohibition AD-21 actually carries. Neither group ever
contributes a member to the `exif` map.

## 6. Declared divergences from the spine's Source Tree

Both are permitted by the file-ownership split these stories worked under, and
neither changes a contract:

- `MetadataRow.tsx`, `SectionHeading.tsx` and `ExifBlock.tsx` live at
  `src/components/detail/` rather than `src/components/`, because these stories
  could only create new components under that subdirectory while another agent
  owned `src/components/`. They are the same three components the spine names,
  one per file, named for the file.
- `src/lib/detail/findNode.ts` is not in the spine's tree. It exists because
  both `App.tsx`'s resolution effect and `DetailPane` need the `TreeNode` behind
  `selectedPath`, and AD-6 forbids the reducer computing a path from `rootNode`;
  authoring the walk once keeps two call sites from writing two subtly different
  traversals. It is pure, synchronous, framework-free core code.
