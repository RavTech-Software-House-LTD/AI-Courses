#!/usr/bin/env bash
# Headless structured output (slide 12) — same audit, but the answer comes back
# as SCHEMA-VALIDATED JSON, not prose. --json-schema makes Claude's final
# answer conform to the schema (it retries on mismatch), so a script can pipe
# the result straight into the next tool — no regex-scraping prose.
# Run from anywhere:  scripts/money-audit-structured.sh
set -euo pipefail
cd "$(dirname "$0")/.."

SCHEMA='{
  "type": "object",
  "properties": {
    "clean": { "type": "boolean" },
    "violations": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "file":    { "type": "string" },
          "line":    { "type": "integer" },
          "snippet": { "type": "string" },
          "fix":     { "type": "string" }
        },
        "required": ["file", "line", "fix"]
      }
    }
  },
  "required": ["clean", "violations"]
}'

claude -p "Audit src/ for CLAUDE.md money violations: any float used for money
(amounts, prices, tax). List every violation. Do not edit anything." \
  --model sonnet \
  --allowedTools "Read" "Grep" "Glob" \
  --max-turns 15 \
  --max-budget-usd 1 \
  --json-schema "$SCHEMA" \
  | uv run python -m json.tool
