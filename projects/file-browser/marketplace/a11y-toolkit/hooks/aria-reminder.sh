#!/usr/bin/env bash
# Shipped INSIDE the plugin (Level 6, "CI integration": ship hooks via a plugin —
# one versioned bundle instead of hand-syncing settings.json per repo).
# Fires after every Edit/Write; speaks only when the edited file is a component.
# PostToolUse plain stdout never reaches Claude — additionalContext JSON does.
f=$(jq -r '.tool_input.file_path // ""' 2>/dev/null)
case "$f" in
  */src/components/*.tsx) jq -n '{hookSpecificOutput:{hookEventName:"PostToolUse",additionalContext:"a11y-toolkit: a component under src/components/ was edited. The WAI-ARIA treeview contract (AD-10) requires role, aria-level, aria-expanded and aria-selected to stay intact; /a11y verifies it."}}' ;;
esac
exit 0
