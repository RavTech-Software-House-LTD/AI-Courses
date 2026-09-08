import { useState } from 'react'
import '../styles/imagePreview.css'

export type ImagePreviewPaneProps = {
  /**
   * The current selection's resolved object URL, or `undefined` while it is
   * still in flight, when `getFile` returned `undefined`, or (per
   * `spec-image-preview.md`'s Never clause) when there is nothing to show yet.
   * The caller (`App.tsx`) mounts this component only for an image selection
   * (`fileKind(node) === 'image'`) and unmounts it otherwise — this component
   * never makes that eligibility decision itself, and never reads bytes or
   * calls a port: it is presentational, like `DetailPane`.
   */
  src: string | undefined
}

/**
 * The right-of-detail preview pane. Renders nothing but its own empty frame
 * until `src` resolves, so the pane's width is stable across the resolution
 * window instead of popping in once the bytes are read.
 *
 * `object-fit: contain` plus `max-width`/`max-height: 100%` (imagePreview.css)
 * is deliberately paired with no explicit `width`/`height: 100%` on the `img`:
 * that combination would let `object-fit: contain` *upscale* a small image to
 * fill the pane, which the spec's Always clause forbids ("capped at its
 * natural pixel size — it shrinks to fit the pane but is never upscaled past
 * its natural size"). Left at `auto`, the image's own intrinsic size is the
 * ceiling and the two `max-*` rules only ever shrink it.
 */
function ImagePreviewPane({ src }: ImagePreviewPaneProps) {
  // A `src` that has already fired `onerror` once. Comparing against the
  // *current* `src` (rather than a plain boolean) means a different image —
  // including a fresh object URL for the very same underlying file — always
  // gets a fresh attempt, with no separate reset effect needed.
  const [brokenSrc, setBrokenSrc] = useState<string | undefined>(undefined)

  const showImage = src !== undefined && src !== brokenSrc

  return (
    <aside className="image-preview-pane" aria-label="Image preview">
      {showImage && (
        <img
          className="image-preview-pane-img"
          src={src}
          // The file's own name is already the detail pane's heading right
          // next to this pane; an empty alt marks the image decorative rather
          // than repeating that name as redundant alt text.
          alt=""
          onError={() => setBrokenSrc(src)}
        />
      )}
    </aside>
  )
}

export default ImagePreviewPane
