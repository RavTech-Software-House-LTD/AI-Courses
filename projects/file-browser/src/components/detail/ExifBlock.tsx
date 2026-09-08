import MetadataRow from './MetadataRow'
import SectionHeading from './SectionHeading'

type ExifBlockProps = {
  /**
   * AD-15's allowlisted map, already stringified and already in render order.
   * The block is rendered only for a non-empty map, so there is no empty panel
   * and no "No EXIF data" placeholder anywhere in the app.
   */
  exif: Record<string, string>
}

/**
 * AD-15 — the tag keys are exactly the allowlist; these are the human labels
 * they render under. Display wording lives here, never in the map itself, so
 * the map stays a faithful record of what the file carried.
 */
const EXIF_LABELS: Record<string, string> = {
  Make: 'Camera Make',
  Model: 'Camera Model',
  DateTimeOriginal: 'Date Taken',
  GPSLatitude: 'GPS Latitude',
  GPSLongitude: 'GPS Longitude',
}

/**
 * `{components.exif-block}` — a tonal inset on `{colors.surface-sidebar}` at
 * `{rounded.md}` with a hairline border and no shadow: recessed, not floating.
 *
 * Render order is the map's insertion order, which `imageDetail.ts` fixes as
 * the allowlist order, so two images with different tag sets still list their
 * shared fields in the same sequence.
 */
function ExifBlock({ exif }: ExifBlockProps) {
  const headingId = 'detail-section-exif'

  return (
    <section className="detail-section" aria-labelledby={headingId}>
      <SectionHeading text="EXIF" id={headingId} />
      <div className="exif-block">
        <dl className="metadata-list">
          {Object.entries(exif).map(([tagName, value]) => (
            <MetadataRow key={tagName} label={EXIF_LABELS[tagName] ?? tagName} value={value} />
          ))}
        </dl>
      </div>
    </section>
  )
}

export default ExifBlock
