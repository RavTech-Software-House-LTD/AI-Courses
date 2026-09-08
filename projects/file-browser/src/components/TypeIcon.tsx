import type { FileKind } from '../lib/fileKind'

/**
 * UX-DR11, AD-10 — DESIGN.md distinguishes the three entry types by colour and
 * shape alone, so each icon carries an accessible name: "Folder", "File" or
 * "Image file". Without it a screen-reader user hears three identical rows.
 *
 * AD-23 — the `kind` prop is a `FileKind` and nothing else. This component
 * never sees `meta.type`, an extension, or a `TreeNode`, so it structurally
 * cannot re-derive image-ness from a second source.
 *
 * The glyphs are inline SVG painted in `currentColor`; the tint comes from the
 * `{colors.icon-*}` token applied in CSS, so no colour literal appears here.
 */

type TypeIconProps = {
  kind: FileKind
}

const ACCESSIBLE_NAMES: Record<FileKind, string> = {
  folder: 'Folder',
  file: 'File',
  image: 'Image file',
}

function IconShape({ kind }: TypeIconProps) {
  if (kind === 'folder') {
    return (
      <path d="M1.5 3.5A1.5 1.5 0 0 1 3 2h3.2l1.4 1.6H13a1.5 1.5 0 0 1 1.5 1.5v6.4A1.5 1.5 0 0 1 13 13H3a1.5 1.5 0 0 1-1.5-1.5z" />
    )
  }

  if (kind === 'image') {
    return (
      <>
        {/* Frame drawn as an even-odd ring so the glyph reads as a picture
            outline rather than a solid block at 16px. */}
        <path
          fillRule="evenodd"
          d="M1.5 3.4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v9.2a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1zm1.3.3v8.6h10.4V3.7z"
        />
        <circle cx="5.4" cy="5.9" r="1.1" />
        <path d="M3.4 11.7 6.3 8.3l2 2 2.2-1.9 2.6 3.3z" />
      </>
    )
  }

  return (
    <path d="M3.5 1.5h5L12.5 5.5v9a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1zM8.5 1.5v4h4z" />
  )
}

function TypeIcon({ kind }: TypeIconProps) {
  return (
    <svg
      className={`type-icon type-icon-${kind}`}
      viewBox="0 0 16 16"
      role="img"
      aria-label={ACCESSIBLE_NAMES[kind]}
      focusable="false"
    >
      <IconShape kind={kind} />
    </svg>
  )
}

export default TypeIcon
