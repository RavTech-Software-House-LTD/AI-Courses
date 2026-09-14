#!/usr/bin/env bash
# Shipped INSIDE the plugin (Level 6, "CI integration": ship hooks via a plugin —
# one versioned bundle instead of hand-syncing settings.json per repo).
# Fires after every Edit/Write; speaks only when the edited file is a component.
f=$(jq -r '.tool_input.file_path // ""' 2>/dev/null)
case "$f" in
  */src/components/*.tsx) echo "a11y-toolkit: you edited a component — keep role/aria-level/aria-expanded/aria-selected intact (AD-10). Run /a11y to verify." ;;
esac
exit 0
