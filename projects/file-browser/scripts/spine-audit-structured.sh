#!/usr/bin/env bash
# Headless audit whose ANSWER is schema-validated JSON (Level 7, "Headless mode").
#
# Same audit as spine-audit.sh, but `--json-schema` (with `--output-format json`)
# forces the final answer into a shape a script can consume without regex-scraping
# prose. The envelope is the same as spine-audit.sh; the validated object sits in
# its `structured_output` field (the model retries on a schema mismatch). An
# invalid schema exits with `Error: --json-schema is not a valid JSON Schema`.
set -euo pipefail
cd "$(dirname "$0")/.."
TARGET="${1:-src/}"

SCHEMA='{
  "type": "object",
  "required": ["clean", "violations"],
  "properties": {
    "clean": { "type": "boolean" },
    "violations": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["file", "line", "rule", "snippet", "fix"],
        "properties": {
          "file": { "type": "string" },
          "line": { "type": "integer" },
          "rule": { "type": "string", "enum": ["layer-boundary", "kind-discriminant", "banned-api", "absence-undefined"] },
          "snippet": { "type": "string" },
          "fix": { "type": "string" }
        }
      }
    }
  }
}'

claude -p "Audit ${TARGET} against CLAUDE.md §1 Forbidden (layer-boundary, kind-discriminant, banned-api, absence-undefined). Return every violation with file, 1-based line, rule, snippet and a one-line fix; clean=true when there are none." \
  --tools "Read,Grep,Glob" \
  --disallowedTools "mcp__*" \
  --max-turns 15 \
  --max-budget-usd 1 \
  --output-format json \
  --json-schema "$SCHEMA" \
  < /dev/null \
  | jq '{total_cost_usd, num_turns, structured_output}'
