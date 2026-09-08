import { fileKind } from '../fileKind';
import type { DeepDetailHandler, TreeNode } from '../types';
import { imageDetail } from './imageDetail';

/**
 * AD-8, AD-16 — the capability registry: one pure, synchronous lookup that maps
 * a node to the handler that applies to it.
 *
 * It performs no I/O, holds no reference to a `FolderSource`, and reads no
 * bytes. `undefined` means "nothing deep to extract from this node": the
 * resolution effect dispatches `{ status: 'not-applicable' }` without ever
 * calling `getFile`, so a non-image file is never opened.
 *
 * AD-23 — image-ness is decided by `fileKind` and by nothing else. The tree
 * row's icon reads the same predicate, so a green image icon and a resolved
 * handler can never disagree.
 *
 * Adding a second deep-detail type (PRD §6.2 defers PDF page count, hashes) is
 * a new branch here plus a new module beside `imageDetail.ts` — no new AD, and
 * no change at the call site.
 */
export function resolveHandler(node: TreeNode): DeepDetailHandler | undefined {
  return fileKind(node) === 'image' ? imageDetail : undefined;
}
