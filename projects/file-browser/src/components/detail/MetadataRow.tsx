type MetadataRowProps = {
  label: string
  value: string
}

/**
 * AD-11 — `{components.metadata-row}` renders label above, value below, in
 * every section of the pane. The `<dt>` / `<dd>` pairing is what makes that
 * relationship real for a screen reader rather than a visual coincidence.
 *
 * Absence is the caller's business: this component is only ever rendered for a
 * value that exists, so there is no blank row and no `"unknown"` anywhere.
 */
function MetadataRow({ label, value }: MetadataRowProps) {
  return (
    <div className="metadata-row">
      <dt className="metadata-row-label">{label}</dt>
      <dd className="metadata-row-value">{value}</dd>
    </div>
  )
}

export default MetadataRow
