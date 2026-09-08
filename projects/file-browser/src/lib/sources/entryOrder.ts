import type { TreeNode } from '../types.ts';

/**
 * AD-22 — the two ordering-and-filtering rules that both folder-source
 * adapters must apply *identically*, extracted so the File System Access
 * adapter and the `webkitdirectory` fallback import them instead of each
 * carrying a comparator that could drift.
 *
 * Adapters own ordering; the tree never sorts.
 *
 * Relative imports in `sources/` carry the `.ts` extension
 * (`allowImportingTsExtensions` is on, `noEmit` is on) so these modules also
 * run unbundled under `node --experimental-strip-types`, which is what gives
 * the walk executable evidence without a native OS file dialog.
 */

/**
 * AD-22 — entries whose name begins with `.` are excluded by both adapters.
 * Applied *before* the walk descends, so a dot-directory is never enumerated.
 */
export function isHiddenEntryName(name: string): boolean {
  return name.startsWith('.');
}

/**
 * AD-22 — siblings order folders before files, then by
 * `localeCompare(other, undefined, { numeric: true, sensitivity: 'base' })`:
 * numeric-aware (`img9` before `img10`) and case-insensitive (`Apple` before
 * `zebra`). That comparison is the primary key and is unchanged.
 *
 * The trailing code-unit comparison is a **tie-break, not a second rule**: it
 * runs only where AD-22's comparison already returned 0. `sensitivity: 'base'`
 * calls names differing only in case or accent equal (`README` / `readme`,
 * `resume` / `résumé`), and `Array.prototype.sort` is stable, so a tie group
 * would keep whatever order enumeration happened to yield —
 * `FileSystemDirectoryHandle.values()` here, a flat `FileList` in the
 * `webkitdirectory` fallback. Two adapters would then emit different orders for
 * the same folder, which is exactly what AD-22's "applied identically by both"
 * forbids and what extracting this module exists to prevent. A total order
 * makes the result independent of enumeration order for both.
 */
export function compareTreeNodes(a: TreeNode, b: TreeNode): number {
  if (a.kind !== b.kind) {
    return a.kind === 'folder' ? -1 : 1;
  }

  const byLocale = a.name.localeCompare(b.name, undefined, {
    numeric: true,
    sensitivity: 'base',
  });
  if (byLocale !== 0) {
    return byLocale;
  }

  if (a.name === b.name) {
    return 0;
  }
  return a.name < b.name ? -1 : 1;
}
