#!/usr/bin/env bash
# Headless mode (slide 12) — Claude Code as a shell tool: one prompt, one exit.
#   -p / --print          run a single non-interactive turn and exit
#   --output-format json  machine-readable envelope: .result, .total_cost_usd,
#                         .session_id, .num_turns  (also: text | stream-json)
#   --allowedTools        pre-approve ONLY these tools — nothing else can run
#                         without a human, so a read-only audit stays read-only
#   --max-turns / --max-budget-usd   the slide-13 safety rails: bound the loop
#                         by iterations AND by dollars
# Run from anywhere:  scripts/money-audit.sh
set -euo pipefail
cd "$(dirname "$0")/.."

claude -p "Audit src/ for CLAUDE.md money violations: any float used for money
(amounts, prices, tax). Report each as file:line — violation — suggested fix.
Do not edit anything." \
  --model sonnet \
  --allowedTools "Read" "Grep" "Glob" \
  --max-turns 15 \
  --max-budget-usd 1 \
  --output-format json \
  | uv run python -m json.tool
