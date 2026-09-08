import type { TreeNode } from '../types';

/**
 * AD-2 — the single port both folder-acquisition adapters implement, so no
 * consumer downstream knows which one ran.
 *
 * AD-3 — byte access is the port's business: every byte-reading call site
 * obtains its `File` through `getFile` and never reaches into a node's
 * underlying handle.
 *
 * Story 1.2 declared `getFile`, the member AD-3 fixes verbatim; Story 1.3 adds
 * `getRoot` to this same interface. There is exactly one `FolderSource`, never
 * a second port.
 */
export interface FolderSource {
  /**
   * AD-17 — resolves `undefined` for every foreseeable failure (permission
   * lapsed or a re-prompt declined, entry gone since the pick, read aborted)
   * and **never rejects**.
   */
  getFile(node: TreeNode): Promise<File | undefined>;

  /**
   * AD-5 — the fully materialized tree produced by the single walk that ran
   * before this source existed. **Synchronous by contract**: the tree is
   * complete the moment a `FolderSource` can be handed out, and an async
   * accessor would invite the lazy per-expand read AD-5 bans.
   *
   * AD-22 — the root carries `path: ""` and the picked folder's own name;
   * children are already ordered and filtered by the adapter, so no consumer
   * sorts.
   *
   * This accessor is the only way the root leaves an adapter: both adapters
   * hand the tree over through this one member, so nothing downstream branches
   * on which one ran.
   */
  getRoot(): TreeNode;
}
