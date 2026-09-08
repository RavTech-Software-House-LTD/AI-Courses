type SectionHeadingProps = {
  /** The literal, already-capitalized label: "FILE INFO", "IMAGE", "EXIF". */
  text: string
  /** Ties the heading to the list it labels, for assistive technology. */
  id: string
}

/**
 * `{components.section-heading}` — small tracked-out caps labeling a metadata
 * group, mirroring Finder's Inspector panel labels. The caps are in the copy,
 * not in a `text-transform`, so what the DOM says is what the eye reads.
 *
 * A heading renders only when its group has at least one row (absence
 * convention); the caller enforces that, since only the caller knows.
 */
function SectionHeading({ text, id }: SectionHeadingProps) {
  return (
    <h3 className="detail-section-heading" id={id}>
      {text}
    </h3>
  )
}

export default SectionHeading
