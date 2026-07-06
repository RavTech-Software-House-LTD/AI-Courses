#!/bin/sh
# Run one BMAD workflow as a headless Claude Code session and capture a
# command+output transcript under demo-run/transcripts/.
#
# usage: run-workflow.sh <NN-slug> <prompt-file> [extra claude args...]
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NAME="$1"; PROMPT_FILE="$2"; shift 2
export PATH="/opt/homebrew/bin:$PATH"
T="$ROOT/demo-run/transcripts/$NAME.md"
{
  echo "# $NAME"
  echo
  echo '## Command'
  echo '```'
  echo "claude -p @demo-run/inputs/prompts/$(basename "$PROMPT_FILE") $*"
  echo '```'
  echo
  echo '## Driving prompt'
  echo
  cat "$PROMPT_FILE"
  echo
  echo '## Output'
  echo
} > "$T"
cd "$ROOT"
/Users/netanele/.local/bin/claude -p "$(cat "$PROMPT_FILE")" "$@" 2>&1 | tee -a "$T"
