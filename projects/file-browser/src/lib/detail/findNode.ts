import type { TreeNode } from '../types';

/**
 * The one path → node lookup in the app.
 *
 * Both consumers of `selectedPath` need the node itself, not the string: the
 * AD-13 resolution effect in `App.tsx` needs it for `resolveHandler(node)` and
 * `getFile(node)`, and `DetailPane` needs it for FILE INFO. Authoring it once
 * here keeps the reducer free of the tree walk AD-6 forbids it, and keeps two
 * call sites from writing two subtly different traversals.
 *
 * Pure and synchronous: no I/O, no store, no React.
 *
 * AD-18 — `kind` is the only folder/file test, and `children` is always an
 * array on a folder. The root's own path is `""` (AD-4), so `findNodeByPath`
 * can return the root when asked for it.
 */
export function findNodeByPath(root: TreeNode, path: string): TreeNode | undefined {
  if (root.path === path) {
    return root;
  }

  if (root.kind !== 'folder') {
    return undefined;
  }

  // A descendant's path is always the ancestor's path plus a separator, so a
  // subtree that cannot contain the target is skipped rather than walked. The
  // root (path `""`) is the one node every path descends from.
  for (const child of root.children) {
    if (path !== child.path && !path.startsWith(`${child.path}/`)) {
      continue;
    }
    const found = findNodeByPath(child, path);
    if (found !== undefined) {
      return found;
    }
  }

  return undefined;
}

/**
 * The selected node as a *file* node, or `undefined` when nothing is selected,
 * the path no longer exists, or it names a folder.
 *
 * This is the single expression `App.tsx` needs for `DetailPane`'s `node` prop
 * and for the resolution effect, so neither has to repeat the guard.
 */
export function findFileByPath(
  root: TreeNode | undefined,
  path: string | undefined,
): TreeNode | undefined {
  if (root === undefined || path === undefined) {
    return undefined;
  }

  const node = findNodeByPath(root, path);
  return node !== undefined && node.kind === 'file' ? node : undefined;
}
