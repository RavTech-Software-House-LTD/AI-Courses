#!/usr/bin/env bash
# PreToolUse guard (exit-2 form, bash + jq) — blocks dangerous shell (Level 6 "PreToolUse — the most important hook").
#
# Contract: the event arrives as JSON on stdin; `exit 2` blocks the tool call and
# stderr is fed back to Claude as the reason; `exit 0` allows; any other non-zero
# is a non-blocking error. PreToolUse is the only hook that can veto ANY tool call
# before it runs. Several hooks on one event run in parallel; deny > defer > ask > allow.
# Test standalone:  .claude/hooks/guard-bash.sh < .claude/hooks/samples/pre_bash_dangerous.json
set -u

input=$(cat)
if ! cmd=$(printf '%s' "$input" | jq -er '.tool_input.command // ""'); then
  echo "BLOCKED by guard-bash hook: malformed hook input (failing closed)." >&2
  exit 2
fi

block() {
  printf 'BLOCKED by guard-bash hook: %s.\nCommand: %s\nSee CONTRACT.md for what requires human approval.\n' "$1" "$cmd" >&2
  exit 2
}

matches() { printf '%s' "$cmd" | grep -Eq "$1"; }

matches '(^|[;&|][[:space:]]*)rm[[:space:]]+-[a-zA-Z]*r'      && block "recursive delete (defense-in-depth behind the permissions deny rule)"
matches 'git[[:space:]]+push[[:space:]].*(--force|-f([[:space:]]|$))' && block "force push rewrites shared history"
matches 'curl[^|]*\|[[:space:]]*(ba|z)?sh'                     && block "piping the network into a shell"
matches 'npm[[:space:]]+publish'                               && block "publishing is a human decision"
matches '>>?[[:space:]]*(\.env|\.claude/settings\.json)'       && block "secrets and harness config are human-managed (CONTRACT.md: Never)"

exit 0
