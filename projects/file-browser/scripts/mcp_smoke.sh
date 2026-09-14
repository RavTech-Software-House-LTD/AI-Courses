#!/usr/bin/env bash
# MCP by hand — the JSON-RPC 2.0 frames Claude Code exchanges with a stdio server
# (Level 5, "JSON-RPC under the hood" / "The transports").
#
# Pipes four raw frames into mcp_servers/design-tokens.ts and prints what comes
# back, one JSON object per line: initialize → notifications/initialized →
# tools/list → tools/call get_token. Run from the project root:
#
#     scripts/mcp_smoke.sh            # pretty-printed with jq
#     scripts/mcp_smoke.sh --raw      # the exact bytes
set -euo pipefail
cd "$(dirname "$0")/.."

frames='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"mcp_smoke","version":"0.0.1"}}}
{"jsonrpc":"2.0","method":"notifications/initialized"}
{"jsonrpc":"2.0","id":2,"method":"tools/list"}
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_token","arguments":{"name":"--colors-accent-selected"}}}
{"jsonrpc":"2.0","id":4,"method":"resources/read","params":{"uri":"tokens://css"}}'

if [[ "${1:-}" == "--raw" ]]; then
  printf '%s\n' "$frames" | node --experimental-strip-types mcp_servers/design-tokens.ts 2>/dev/null
else
  printf '%s\n' "$frames" | node --experimental-strip-types mcp_servers/design-tokens.ts 2>/dev/null \
    | jq -c '{id, method, result: (.result | if type=="object" then (if .tools then {tools: [.tools[].name]} elif .contents then {contents: "<\(.contents[0].text|length) bytes of css>"} else . end) else . end)}'
fi
