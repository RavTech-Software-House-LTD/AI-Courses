import { formatDateTime, formatPixels, formatSize } from '../lib/format'
import type { DeepDetail, TreeNode } from '../lib/types'
import EmptyState from './EmptyState'
import ExifBlock from './detail/ExifBlock'
import MetadataRow from './detail/MetadataRow'
import SectionHeading from './detail/SectionHeading'
import '../styles/detail.css'

/** EXPERIENCE.md § State Patterns — verbatim, not paraphrased. */
const NO_SELECTION_MESSAGE = 'Select a file to see its details.'

export type DetailPaneProps = {
  /**
   * The selected **file** node, straight from the store's tree, or `undefined`
   * when nothing is selected. `App.tsx` resolves it with `findFileByPath` from
   * `lib/detail/findNode.ts`; a folder selection and a path that no longer
   * exists both arrive here as `undefined` and render the empty state.
   */
  node: TreeNode | undefined
  /**
   * AD-13 — the resolved deep detail for `node`, already unwrapped from the
   * store's `{ path, detail }` stamp (the reducer guarantees the stamp matches
   * the current selection). `undefined` means "not resolved yet": FILE INFO
   * still renders immediately, and the IMAGE and EXIF sections mount when the
   * result arrives. No spinner, no skeleton, no blanked pane.
   */
  deepDetail: DeepDetail | undefined
}

/**
 * The right-hand pane: FILE INFO always, IMAGE and EXIF only when the file has
 * them.
 *
 * FR-3, AD-14 — every FILE INFO value comes from the `TreeNode` already in the
 * store. This component reads no bytes, holds no state, calls no port, and
 * starts no effect; byte access for deep detail is the AD-13 resolution effect's
 * job in `App.tsx`.
 *
 * Conventions — absence: a row whose value is missing is not rendered. There is
 * no blank row, no `"unknown"`, and no placeholder. There are no owner,
 * permissions or created rows at all: browsers cannot report them, and
 * `lastModified` is never relabelled "Created".
 */
function DetailPane({ node, deepDetail }: DetailPaneProps) {
  if (node === undefined || node.kind !== 'file') {
    return (
      <div className="detail detail-empty">
        <EmptyState message={NO_SELECTION_MESSAGE} />
      </div>
    )
  }

  const size = formatSize(node.meta.size)
  const lastModified = formatDateTime(node.meta.lastModified)

  const dimensions = deepDetail?.status === 'ok' ? deepDetail.dimensions : undefined
  const width = dimensions === undefined ? undefined : formatPixels(dimensions.width)
  const height = dimensions === undefined ? undefined : formatPixels(dimensions.height)

  const exif = deepDetail?.status === 'ok' ? deepDetail.exif : undefined
  const hasExif = exif !== undefined && Object.keys(exif).length > 0

  return (
    // EXPERIENCE.md — selecting a different file fully replaces the pane's
    // contents. Keying on the path makes that a remount rather than a diff, so
    // no row of the previous file can survive into the new one, and there is no
    // transition animation to carry one across.
    <div className="detail" key={node.path}>
      <h2 className="detail-file-name">{node.name}</h2>

      <section className="detail-section" aria-labelledby="detail-section-file-info">
        <SectionHeading text="FILE INFO" id="detail-section-file-info" />
        <dl className="metadata-list">
          <MetadataRow label="Name" value={node.name} />
          {size !== undefined && <MetadataRow label="Size" value={size} />}
          {node.meta.type !== undefined && <MetadataRow label="Type" value={node.meta.type} />}
          {lastModified !== undefined && (
            <MetadataRow label="Last Modified" value={lastModified} />
          )}
        </dl>
      </section>

      {/*
        AD-21 — the IMAGE section exists only when the parse produced usable
        encoded dimensions. Its heading never renders above zero rows, and a
        non-image never reaches this branch at all: its detail is
        `'not-applicable'`, which carries no dimensions.
      */}
      {width !== undefined && height !== undefined && (
        <section className="detail-section" aria-labelledby="detail-section-image">
          <SectionHeading text="IMAGE" id="detail-section-image" />
          <dl className="metadata-list">
            <MetadataRow label="Width" value={width} />
            <MetadataRow label="Height" value={height} />
          </dl>
        </section>
      )}

      {/*
        AD-7, AD-15 — the EXIF block renders only for an `'ok'` result with a
        non-empty allowlisted map. An image carrying no camera data omits the
        block entirely: no empty panel, no placeholder, no error.
      */}
      {hasExif && <ExifBlock exif={exif} />}
    </div>
  )
}

export default DetailPane
