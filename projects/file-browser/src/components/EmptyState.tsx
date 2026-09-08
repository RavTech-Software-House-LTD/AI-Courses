type EmptyStateProps = {
  message: string
}

/**
 * Centered, muted copy shown wherever a pane has nothing to display.
 * Purely presentational: it holds no state and reads no store.
 */
function EmptyState({ message }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <p className="empty-state-text">{message}</p>
    </div>
  )
}

export default EmptyState
