/**
 * Shared domain shapes for the whole app, authored once (AD-14, AD-18, AD-7,
 * AD-21, AD-16). Every consumer — adapters, store, components — imports these
 * rather than declaring its own copy.
 *
 * Absence convention: an absent value is `undefined`, never `null`, never `""`,
 * never `"unknown"`.
 */

/**
 * AD-14 — every file node carries complete metadata, populated during the pick
 * walk. All three fields are **required**; `type` is required-but-nullable
 * (`string | undefined`), not optional, because `File.type === ''` normalizes
 * to `undefined` at the adapter boundary and the field must always be present.
 */
export type FileMeta = {
  size: number;
  type: string | undefined;
  lastModified: number;
};

/**
 * AD-18 — a closed discriminated union on `kind`. `kind` is the **only**
 * permitted folder/file test: never `children`, never the presence of `meta`,
 * never the extension. `children` is always an array on a folder and `[]` for
 * an empty one; a directory that throws during enumeration yields
 * `{ kind: 'folder', children: [], unreadable: true }`.
 *
 * AD-4 — `path` is a POSIX-style path relative to the picked root with no
 * leading slash; the root node's path is `""`.
 */
export type TreeNode =
  | { kind: 'folder'; path: string; name: string; children: TreeNode[]; unreadable?: true }
  | { kind: 'file';   path: string; name: string; meta: FileMeta };

/**
 * AD-7 — deep-detail extraction resolves to this three-member union and
 * rejects for nothing the app can foresee. "In flight" is not a member: it is
 * `deepDetail === undefined` (AD-13). An image with no allowlisted EXIF tags is
 * `'ok'` with an empty map, not `'unreadable'`.
 *
 * AD-21 — `dimensions` is optional on `'ok'`: when the parse yields no image
 * size the Width/Height rows are simply not rendered.
 */
export type DeepDetail =
  | { status: 'not-applicable' }
  | { status: 'ok'; dimensions?: { width: number; height: number }; exif: Record<string, string> }
  | { status: 'unreadable' };

/**
 * AD-16 — one arity, forever. A handler never sees a `TreeNode` and never sees
 * a `FolderSource`.
 */
export type DeepDetailHandler = (file: File) => Promise<DeepDetail>;

/**
 * spec-image-preview — the resolved preview image for the current selection: an
 * object URL built from the same `File` the deep-detail resolution effect
 * already read, plus the path it was built for.
 *
 * Path-stamped the same way `AppState.deepDetail` is: the reducer only ever
 * admits one whose `path` matches `selectedPath` (AD-13's pattern, applied
 * here). The `url` itself is never read back to revoke it — that is the
 * resolution effect's cleanup function's job in `App.tsx` (see the Design
 * Notes in `spec-image-preview.md`), so the reducer that holds this value
 * stays free of I/O.
 */
export type ImagePreview = { path: string; url: string };
