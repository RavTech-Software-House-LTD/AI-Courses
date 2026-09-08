import { useCallback, useEffect, useReducer } from 'react'
import { findFileByPath } from './lib/detail/findNode'
import { resolveHandler } from './lib/detail/registry'
import { fileKind } from './lib/fileKind'
import { pickFolder } from './lib/sources/pickFolder'
import { appReducer, initialAppState } from './state/appReducer'
import DetailPane from './components/DetailPane'
import EmptyState from './components/EmptyState'
import ImagePreviewPane from './components/ImagePreviewPane'
import SidebarTree from './components/SidebarTree'
import Toolbar from './components/Toolbar'

const COLD_OPEN_MESSAGE = 'Choose a folder to get started.'

/**
 * AD-6 — the single store lives here. Every component below is presentational
 * and receives what it renders plus a callback that dispatches a past-tense
 * fact.
 *
 * AD-2 — this file never learns which adapter ran. `pickFolder` returns a
 * resolved `PickResult`, so no `DOMException` name is inspected outside
 * `src/lib/sources/`.
 *
 * AD-13, AD-16 — the deep-detail resolution effect lives here too, because this
 * is the only component holding both `folderSource` and `selectedPath`.
 */
function App() {
  const [state, dispatch] = useReducer(appReducer, initialAppState)

  const handlePickFolder = useCallback(async () => {
    // AD-20 — `PICK_STARTED` increments the token to exactly this value and the
    // button is disabled for the duration, so no second pick can interleave and
    // claim it. Every result is stamped and a stale one is dropped by the
    // reducer.
    const token = state.pickToken + 1
    dispatch({ type: 'PICK_STARTED' })

    const result = await pickFolder()

    if (result.ok) {
      dispatch({
        type: 'FOLDER_PICKED',
        token,
        // AD-5 — synchronous by contract: the walk finished before the source
        // existed.
        rootNode: result.source.getRoot(),
        folderSource: result.source,
        usingFallback: result.usingFallback,
      })
      return
    }

    dispatch({
      type: 'PICKER_FAILED',
      token,
      reason: result.reason,
      usingFallback: result.usingFallback,
    })
  }, [state.pickToken])

  const handleToggle = useCallback((path: string) => {
    dispatch({ type: 'NODE_TOGGLED', path })
  }, [])

  const handleSelect = useCallback((path: string) => {
    dispatch({ type: 'FILE_SELECTED', path })
  }, [])

  /**
   * AD-13, AD-16 — deep-detail resolution. It belongs in the store's owner, not
   * in `DetailPane`, which is presentational and holds no port access.
   *
   * `node` is derived inside the effect so the dependency array stays exactly
   * these three store fields and the effect does not re-run on every render.
   *
   * `deepDetail` itself needs no cancellation flag: a result that lands after
   * the selection moved is discarded by the reducer, which ignores a
   * `DEEP_DETAIL_RESOLVED` whose path is not the current selection. "In
   * flight" is `deepDetail === undefined` and renders as FILE INFO alone — no
   * spinner, no loading flag.
   *
   * spec-image-preview — this effect also builds the selected image's preview
   * object URL, reusing the same `File` read for the parse above rather than
   * calling `getFile` a second time. That part *does* need a local `cancelled`
   * flag, unlike `deepDetail`: a discarded reducer action still leaves an
   * allocated, unrevoked blob URL, which the reducer's path stamp cannot clean
   * up by itself. See the flag's own comment below.
   */
  useEffect(() => {
    const source = state.folderSource
    const node = findFileByPath(state.rootNode, state.selectedPath)
    if (source === undefined || node === undefined) {
      return
    }

    const handler = resolveHandler(node)

    // AD-8 — a non-image reads no bytes at all: `getFile` is never called, so
    // `resolveHandler` must run first.
    if (handler === undefined) {
      dispatch({
        type: 'DEEP_DETAIL_RESOLVED',
        path: node.path,
        detail: { status: 'not-applicable' },
      })
      return
    }

    // spec-image-preview — `objectUrl` is assigned inside the async closure
    // below but must be declared here so this effect's cleanup can read it (a
    // `let` in the enclosing scope is shared by reference, not copied).
    // `cancelled` guards the assignment: if the selection has already moved on
    // by the time `getFile` resolves, the cleanup for *this* effect instance
    // may already have run — with `objectUrl` still `undefined` at that point,
    // since nothing had been created yet — and nothing would revoke a URL
    // created afterwards. Checking `cancelled` first closes exactly that
    // window, so a rapid re-selection can never leak a blob URL.
    let cancelled = false
    let objectUrl: string | undefined

    void (async () => {
      const file = await source.getFile(node)

      // AD-17 — `getFile` never rejects; `undefined` is a foreseeable failure.
      if (file === undefined) {
        console.warn(`Could not read file for deep detail: ${node.path}`)
        dispatch({
          type: 'DEEP_DETAIL_RESOLVED',
          path: node.path,
          detail: { status: 'unreadable' },
        })
        return
      }

      // spec-image-preview — built from the same `File` just read for the deep
      // detail parse below, so an image is never opened twice for one
      // selection. Gated on `fileKind`, per the spec's Always clause naming it
      // "the sole eligibility check" — not on `handler !== undefined`, which
      // only happens to mean the same thing today because `resolveHandler` has
      // exactly one handler; a future non-image handler must not make a
      // preview pane appear for it.
      if (!cancelled && fileKind(node) === 'image') {
        // `createObjectURL` is not documented to throw for a plain `File`, but
        // it is not documented never to either; every other foreseeable
        // failure in this effect (`getFile` returning `undefined`) degrades
        // silently rather than risking an unhandled rejection, so this does
        // too: no preview, no crash, nothing dispatched.
        try {
          objectUrl = URL.createObjectURL(file)
          dispatch({ type: 'PREVIEW_URL_RESOLVED', path: node.path, url: objectUrl })
        } catch {
          console.warn(`Could not build a preview URL: ${node.path}`)
        }
      }

      const detail = await handler(file)

      // AD-7 — the one sanctioned console call, here in the effect and never in
      // `src/lib/` or a render path.
      if (detail.status === 'unreadable') {
        console.warn(`Could not read deep detail: ${node.path}`)
      }

      dispatch({ type: 'DEEP_DETAIL_RESOLVED', path: node.path, detail })
    })()

    // spec-image-preview — React runs this before the next invocation of this
    // effect (a new `folderSource`/`rootNode`/`selectedPath`) and on unmount,
    // which is exactly the pair of moments the spec's Always clause names
    // ("when the selection changes or the component unmounts"): one function
    // covers both without separate bookkeeping for each.
    return () => {
      cancelled = true
      if (objectUrl !== undefined) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [state.folderSource, state.rootNode, state.selectedPath])

  // spec-image-preview — computed once here so both the detail pane and the
  // preview pane's mount decision read the same node, rather than each
  // re-walking the tree with its own `findFileByPath` call.
  const selectedNode = findFileByPath(state.rootNode, state.selectedPath)
  const showPreviewPane = selectedNode !== undefined && fileKind(selectedNode) === 'image'

  return (
    <div className="app">
      <Toolbar
        // AD-22 — the toolbar label is the picked folder's own name; that node
        // is never rendered as a tree row.
        folderName={state.rootNode?.name}
        pickerStatus={state.pickerStatus}
        usingFallback={state.usingFallback}
        onPickFolder={handlePickFolder}
      />
      <div className="app-body">
        {/*
          A plain container, not a `<nav>` landmark: `role="tree"` sits on the
          inner list, and a navigation landmark wrapping a widget of the same
          name would announce "Folder tree" twice. `nav` is also for navigation
          links, which a file treeview is not.

          AD-20 — the sidebar is driven by `rootNode`, which `PICK_STARTED`
          leaves untouched, so an in-flight second pick never blanks the tree.
        */}
        <div className="sidebar">
          {state.rootNode === undefined ? (
            <EmptyState message={COLD_OPEN_MESSAGE} />
          ) : (
            <SidebarTree
              rootNode={state.rootNode}
              expandedPaths={state.expandedPaths}
              selectedPath={state.selectedPath}
              onToggle={handleToggle}
              onSelect={handleSelect}
            />
          )}
        </div>
        <main className="detail-pane" aria-label="File details">
          {/*
            The cold-open copy is App's; the no-selection copy
            ("Select a file to see its details.") is DetailPane's own. The two
            never render at the same time.

            `deepDetail` is handed over unwrapped: the store's `{ path, detail }`
            stamp is an AD-13 staleness guard, not something the pane renders.
          */}
          {state.rootNode === undefined ? (
            <EmptyState message={COLD_OPEN_MESSAGE} />
          ) : (
            <DetailPane node={selectedNode} deepDetail={state.deepDetail?.detail} />
          )}
        </main>
        {/*
          spec-image-preview — mounted only for an image selection, per the
          spec's Always clause ("the preview pane only mounts when the
          selected file is an image — the detail pane stays full-width for
          non-image selections and no-selection, and the app layout shifts
          width when the preview pane mounts/unmounts"). `previewUrl` is
          handed over unwrapped exactly like `deepDetail` above: the reducer's
          path stamp already guarantees it matches `selectedNode` whenever it
          is defined.
        */}
        {showPreviewPane && <ImagePreviewPane src={state.previewUrl?.url} />}
      </div>
    </div>
  )
}

export default App
