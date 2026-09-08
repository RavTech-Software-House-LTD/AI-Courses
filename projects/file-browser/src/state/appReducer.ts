import type { FolderSource } from '../lib/sources/FolderSource';
import type { DeepDetail, ImagePreview, TreeNode } from '../lib/types';

/**
 * AD-6 — the single application store. All cross-component state lives here and
 * changes only by dispatching a named action; no component below the App root
 * holds `useState` for anything another component can observe.
 *
 * The reducer is pure and synchronous: no I/O, no clock, no randomness, and no
 * tree walk. Actions carry resolved facts, never directives — keyboard
 * navigation is computed in the tree component and dispatched as a path.
 *
 * Every case returns the identical `state` object when nothing changes, so
 * React skips the re-render.
 */

/**
 * AD-20 — a closed union. A picker the user dismisses is not a member: it
 * returns to the prior status and changes nothing else.
 */
export type PickerStatus = 'idle' | 'picking' | 'ready' | 'denied';

/**
 * AD-6 — exactly these nine fields, no tenth, *as of Story 2.3*.
 *
 * Declared deviation from AD-6, in the style `imageDetail.ts` uses for AD-21 /
 * AD-15: `spec-image-preview.md` (Image Preview Pane) adds a tenth field,
 * `previewUrl`. AD-6 fixed nine so that no story could widen the store without
 * that widening being visible and deliberate — this is that moment, not an
 * oversight. The alternative was folding a preview URL into `deepDetail`
 * itself, but `DeepDetail` (`lib/types.ts`) is the *parsed* result of one
 * `ExifReader.load` call and never held an object URL; overloading it would
 * make an unrelated union carry a browser resource handle. A sibling
 * path-stamped field, mirroring `deepDetail`'s own shape, was the smaller
 * change. No eleventh field is authorized by this deviation.
 */
export type AppState = {
  folderSource: FolderSource | undefined;
  rootNode: TreeNode | undefined;
  expandedPaths: Set<string>;
  selectedPath: string | undefined;
  focusedPath: string | undefined;
  deepDetail: { path: string; detail: DeepDetail } | undefined;
  pickerStatus: PickerStatus;
  pickToken: number;
  usingFallback: boolean;
  /**
   * spec-image-preview — the resolved `ImagePreview` for `selectedPath`, or
   * `undefined` when nothing has resolved yet (no image selected, still
   * in-flight, or `getFile` returned `undefined`). Stamped by path exactly
   * like `deepDetail`; the reducer never admits a stale one. This field never
   * causes `URL.revokeObjectURL` to be called — the reducer holds no I/O, so
   * that duty stays in the `App.tsx` resolution effect's cleanup function,
   * which runs unconditionally on every re-run and on unmount.
   */
  previewUrl: ImagePreview | undefined;
};

/**
 * AD-6 — exactly these seven past-tense facts, *as of Story 2.3*. No action
 * names a direction.
 *
 * `PICKER_FAILED` carries a `reason` because AD-20 requires two behaviors from
 * this one action — a denial is a status, a dismissal restores the prior one —
 * and the action list is closed, so no later story may add an eighth name.
 *
 * It also carries `usingFallback` because AD-2 sets that flag when *detection*
 * completes, not when a pick succeeds. On a browser without File System Access
 * the fallback input opens and the user may dismiss it: the app is in the
 * fallback path and the badge must show, though no folder was picked. This is a
 * field on an existing action, not an eighth action name.
 *
 * Declared deviation from AD-6, alongside the `AppState` one above:
 * `spec-image-preview.md` adds an eighth name, `PREVIEW_URL_RESOLVED`, mirroring
 * `DEEP_DETAIL_RESOLVED`'s own shape and staleness rule. No ninth name is
 * authorized by this deviation.
 */
export type AppAction =
  | { type: 'PICK_STARTED' }
  | {
      type: 'FOLDER_PICKED';
      token: number;
      rootNode: TreeNode;
      folderSource: FolderSource;
      usingFallback: boolean;
    }
  | {
      type: 'PICKER_FAILED';
      token: number;
      reason: 'denied' | 'cancelled';
      usingFallback: boolean;
    }
  | { type: 'NODE_TOGGLED'; path: string }
  | { type: 'FILE_SELECTED'; path: string }
  | { type: 'FOCUS_SET'; path: string }
  | { type: 'DEEP_DETAIL_RESOLVED'; path: string; detail: DeepDetail }
  | { type: 'PREVIEW_URL_RESOLVED'; path: string; url: string };

export const initialAppState: AppState = {
  folderSource: undefined,
  rootNode: undefined,
  expandedPaths: new Set<string>(),
  selectedPath: undefined,
  focusedPath: undefined,
  deepDetail: undefined,
  pickerStatus: 'idle',
  pickToken: 0,
  usingFallback: false,
  previewUrl: undefined,
};

/**
 * AD-19 — the first visible row of a freshly picked tree. Because
 * `expandedPaths` resets empty in the same reduction, the first visible row is
 * exactly the root's first child: a direct read, not a traversal (AD-6 forbids
 * the reducer computing a path from `rootNode`).
 *
 * A folder with zero entries renders no tree at all (AD-10), so it yields
 * `undefined` and the tree contributes no tab stop.
 */
function firstVisiblePath(rootNode: TreeNode): string | undefined {
  if (rootNode.kind !== 'folder' || rootNode.children.length === 0) {
    return undefined;
  }
  return rootNode.children[0].path;
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    /**
     * AD-20 — increments the token and leaves the tree, selection, expansion
     * and focus untouched, so the previous folder stays interactive while the
     * new walk runs.
     */
    case 'PICK_STARTED':
      return { ...state, pickToken: state.pickToken + 1, pickerStatus: 'picking' };

    /**
     * AD-20 — a stale result is ignored entirely. AD-6/AD-19 — a live one
     * replaces the tree and resets expansion, selection, focus and deep detail
     * in one atomic reduction. `usingFallback` is sticky: once the fallback
     * adapter has run, the session keeps the flag.
     */
    case 'FOLDER_PICKED':
      if (action.token !== state.pickToken) {
        return state;
      }
      return {
        ...state,
        folderSource: action.folderSource,
        rootNode: action.rootNode,
        expandedPaths: new Set<string>(),
        selectedPath: undefined,
        focusedPath: firstVisiblePath(action.rootNode),
        deepDetail: undefined,
        pickerStatus: 'ready',
        usingFallback: state.usingFallback || action.usingFallback,
        // spec-image-preview — a new pick clears the previous folder's preview
        // just as it clears `deepDetail`; the old blob URL itself is revoked by
        // the resolution effect's cleanup in App.tsx, not here.
        previewUrl: undefined,
      };

    /**
     * AD-20 — a denial is the app's one user-visible error state. A dismissal
     * is not an error: the status returns to what it was before the pick,
     * which is derived rather than stored so `AppState` stays at nine fields.
     *
     * KNOWN LIMITATION (Story 1.5, AD-20 vs AD-6). AD-20 says a dismissed
     * picker returns `pickerStatus` to its *prior* value. The prior value is
     * not recoverable from AD-6's nine fields in one sequence:
     * `denied -> PICK_STARTED -> dismiss`. Every field that could witness the
     * earlier denial is either untouched by a failed pick (`rootNode`,
     * `folderSource`, `selectedPath`, `focusedPath`, `deepDetail` are all still
     * `undefined`), monotonic (`pickToken`), or owned by something else
     * (`usingFallback`). So the restore derives `'idle' | 'ready'` from whether
     * a tree is loaded, and the "Couldn't access that folder" message
     * disappears when the user opens the picker again and then dismisses it.
     * Storing the prior status would take a tenth field, which AD-6 fixes at
     * nine and no story may widen. The divergence is bounded — the message is
     * lost only after the user has voluntarily re-opened the picker, which is
     * the very retry the message asks for — so the field count wins and the
     * behaviour is recorded here rather than papered over.
     */
    case 'PICKER_FAILED': {
      if (action.token !== state.pickToken) {
        return state;
      }
      // AD-2 — sticky for the session, and set on the failure path too: the
      // fallback adapter having *run* is what the badge reports.
      const usingFallback = state.usingFallback || action.usingFallback;
      if (action.reason === 'denied') {
        return { ...state, pickerStatus: 'denied', usingFallback };
      }
      const restored: PickerStatus = state.rootNode === undefined ? 'idle' : 'ready';
      if (restored === state.pickerStatus && usingFallback === state.usingFallback) {
        return state;
      }
      return { ...state, pickerStatus: restored, usingFallback };
    }

    /**
     * A new `Set` every time, so React sees a changed reference.
     *
     * AD-19 — a collapse that hides the focused row shifts focus to the
     * collapsing ancestor. It is a pure string test with no tree walk, so it
     * belongs in the reducer rather than in the tree component.
     */
    case 'NODE_TOGGLED': {
      const expandedPaths = new Set(state.expandedPaths);
      let focusedPath = state.focusedPath;

      if (expandedPaths.has(action.path)) {
        expandedPaths.delete(action.path);
        if (focusedPath !== undefined && focusedPath.startsWith(`${action.path}/`)) {
          focusedPath = action.path;
        }
      } else {
        expandedPaths.add(action.path);
      }

      return { ...state, expandedPaths, focusedPath };
    }

    /**
     * AD-6 — re-selecting the already-selected path is a no-op: no toggle-off,
     * no deselect-to-empty. AD-13 — a new selection clears `deepDetail` in the
     * same reduction that sets `selectedPath`.
     */
    case 'FILE_SELECTED':
      if (action.path === state.selectedPath) {
        return state;
      }
      // spec-image-preview — a new selection clears the previous preview in the
      // same reduction that clears `deepDetail` (AD-13's pattern). Revoking the
      // old blob URL is the resolution effect's cleanup's job, not this one's.
      return { ...state, selectedPath: action.path, deepDetail: undefined, previewUrl: undefined };

    /**
     * The roving `tabindex` source (AD-19). AD-6 sanctions reading `rootNode`
     * to validate a path (only computing one is forbidden), but the reducer
     * skips that check by choice: only a rendered row can be dispatched, so
     * every path that arrives here is already in the tree.
     */
    case 'FOCUS_SET':
      if (action.path === state.focusedPath) {
        return state;
      }
      return { ...state, focusedPath: action.path };

    /**
     * AD-13 — path-stamped and never partially applied: a result that resolved
     * against a selection the user has since left is discarded, so b.jpg's
     * name can never render beside a.jpg's camera data.
     */
    case 'DEEP_DETAIL_RESOLVED':
      if (action.path !== state.selectedPath) {
        return state;
      }
      return { ...state, deepDetail: { path: action.path, detail: action.detail } };

    /**
     * spec-image-preview — path-stamped exactly like `DEEP_DETAIL_RESOLVED`: a
     * resolved object URL for a selection the user has since left is discarded
     * here. That still leaves the blob URL itself allocated; the resolution
     * effect in `App.tsx` never lets that dispatch fire in the first place once
     * its own `cancelled` guard trips, and its cleanup revokes any URL it did
     * create, so this reducer branch is a second, cheaper line of defense
     * against a rendered stale preview, not the one guarding the leak.
     */
    case 'PREVIEW_URL_RESOLVED':
      if (action.path !== state.selectedPath) {
        return state;
      }
      return { ...state, previewUrl: { path: action.path, url: action.url } };
  }
}
