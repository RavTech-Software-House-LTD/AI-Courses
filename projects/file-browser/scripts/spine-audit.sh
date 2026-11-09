#!/usr/bin/env bash
# Headless audit with the safety rails on (Level 7, "Headless mode" / "Safety in background operations").
#
#   claude -p            runs one prompt through the FULL agent loop, then exits — a fresh session each call
#   --tools              read-only surface: only Read, Grep, Glob exist (no Edit, no Bash)
#   --max-turns 15       hard stop on the agentic loop
#   --max-budget-usd 1   USD cap — headless-only; inside a session budgets are operational (/cost, /usage)
#   --output-format json the envelope carries total_cost_usd, num_turns, session_id and the result text
#
# Deliberately NOT --bare: this run should load .claude/settings.json (the Level-6
# deny list + hooks) and .mcp.json. For reproducible CI runs add --bare (skips
# hooks, MCP, skills, CLAUDE.md; needs ANTHROPIC_API_KEY) — recommended, and the
# future default for -p.
#
# Usage: scripts/spine-audit.sh [path]      (default src/)
set -euo pipefail
cd "$(dirname "$0")/.."
TARGET="${1:-src/}"

claude -p "Audit ${TARGET} against CLAUDE.md §1 Forbidden: (1) any file under src/lib/ importing react, src/state or src/components; (2) a folder/file test that is not node.kind; (3) fetch/localStorage/IndexedDB/createWritable/showSaveFilePicker/removeEntry anywhere in src/; (4) null or '' or 'unknown' used for an absent value. Report file:line, the offending snippet, and a one-line fix. If clean, say CLEAN." \
  --tools "Read,Grep,Glob" \
  --max-turns 15 \
  --max-budget-usd 1 \
  --output-format json \
  | jq '{is_error, num_turns, total_cost_usd, duration_ms, result}'
