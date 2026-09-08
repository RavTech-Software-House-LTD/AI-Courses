import type { TreeNode } from './types';

/**
 * AD-23 — the single file classifier. Both the tree row's icon and the
 * deep-detail registry's dispatch derive from `fileKind`; neither re-derives
 * image-ness from `meta.type` or the extension.
 */
export type FileKind = 'folder' | 'image' | 'file';

/**
 * The v1 image set, by MIME. Nothing else is an image in v1 — `image/heic`,
 * `image/tiff`, `image/gif`, `image/webp` and `image/svg+xml` take the file
 * icon and the accessible name "File". Widening the set is one line here and
 * moves the icon and the handler together.
 */
const IMAGE_MIME_TYPES: readonly string[] = ['image/jpeg', 'image/png'];

/**
 * The extension fallback, consulted **only** when `meta.type` is `undefined`.
 * A declared MIME type that is not in `IMAGE_MIME_TYPES` is authoritative:
 * `application/octet-stream` on `a.png` classifies as `'file'`.
 */
const IMAGE_EXTENSIONS: readonly string[] = ['.jpg', '.jpeg', '.png'];

export function fileKind(node: TreeNode): FileKind {
  if (node.kind === 'folder') {
    return 'folder';
  }

  const type = node.meta.type;
  if (type !== undefined) {
    return IMAGE_MIME_TYPES.includes(type) ? 'image' : 'file';
  }

  const name = node.name.toLowerCase();
  return IMAGE_EXTENSIONS.some((extension) => name.endsWith(extension)) ? 'image' : 'file';
}
