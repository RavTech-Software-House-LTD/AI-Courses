#!/usr/bin/env bash
# Notification hook — surfaces a notification as a macOS banner
# (Level 6 "SubagentStop & Notification"; Level 7 "/goal lifecycle" wiring).
#
# `notification_type` tells you why it fired. In an interactive session you get
# `permission_prompt` and `idle_prompt` (~60 s after Claude goes quiet — how you
# learn a /goal finished or stalled). `agent_completed` fires for a background
# session (`claude --bg`, `/bg`) only while the agents view (`claude agents`) is open;
# a background session also raises its own `idle_prompt` / `permission_prompt`.
# Never blocks (exit 2 is not honored here); fails open without osascript (Linux, CI).
# Test standalone:  .claude/hooks/notify.sh < .claude/hooks/samples/notification.json
input=$(cat)
kind=$(printf '%s' "$input" | jq -r '.notification_type // "notification"' 2>/dev/null)
msg=$(printf '%s' "$input" | jq -r '.message // "Claude Code needs your attention"' 2>/dev/null)
if command -v osascript >/dev/null 2>&1; then
  osascript -e "display notification \"${msg//\"/\\\"}\" with title \"Claude Code · file-browser · ${kind}\"" >/dev/null 2>&1 || true
fi
exit 0
