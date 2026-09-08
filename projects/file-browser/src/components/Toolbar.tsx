import type { PickerStatus } from '../state/appReducer'
import FallbackBadge from './FallbackBadge'

/**
 * UX-DR2, UX-DR3, UX-DR9, UX-DR12 — the full-width bar above the two panes. It
 * holds the app's only button, the picked folder's name, the fallback badge and
 * the app's only destructive-coloured message.
 *
 * AD-6 — presentational: it holds no state, reads no store, and reports the
 * click upward. `pickerStatus` arrives as a prop and the parent decides what a
 * click means.
 */

type ToolbarProps = {
  folderName: string | undefined
  pickerStatus: PickerStatus
  usingFallback: boolean
  onPickFolder: () => void
}

const LABEL_FIRST_PICK = 'Choose Folder'
const LABEL_SUBSEQUENT_PICK = 'Choose a Different Folder'

/**
 * UX-DR12 — the app's single error message, and the only place
 * `{colors.destructive}` is used anywhere.
 */
const DENIED_MESSAGE = "Couldn't access that folder — try again."

function Toolbar({ folderName, pickerStatus, usingFallback, onPickFolder }: ToolbarProps) {
  // The label follows the tree, not the status: a denied or dismissed pick
  // leaves whatever folder was already loaded in place, so the button keeps
  // offering to replace it.
  const label = folderName === undefined ? LABEL_FIRST_PICK : LABEL_SUBSEQUENT_PICK

  return (
    <header className="toolbar">
      {/* AD-20 — disabled for the duration of an in-flight pick, so a second
          dialog can never be opened over the first. */}
      <button
        type="button"
        className="picker-button"
        onClick={onPickFolder}
        disabled={pickerStatus === 'picking'}
      >
        {label}
      </button>

      {/* UX-DR12 — inline and immediately beside the button it refers to. */}
      {pickerStatus === 'denied' && (
        <p className="toolbar-error" role="alert">
          {DENIED_MESSAGE}
        </p>
      )}

      {/* AD-22 — the toolbar label is `rootNode.name`, the picked folder's own
          name, which is never rendered as a tree row. */}
      {folderName !== undefined && <span className="toolbar-title">{folderName}</span>}

      {usingFallback && <FallbackBadge />}
    </header>
  )
}

export default Toolbar
