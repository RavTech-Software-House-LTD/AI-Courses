#!/usr/bin/env bash
# The MCP handshake by hand — what Claude Code does every session, made visible.
# stdio transport = JSON-RPC 2.0 frames, one per line, over stdin/stdout:
#   1. initialize            (client hello: protocol version + capabilities)
#   2. notifications/initialized  (client ack — a notification, so no id/response)
#   3. tools/list            (introspection: every tool + its input schema)
#   4. tools/call            (invoke revenue_summary with no arguments)
# Expect three JSON result frames on stdout (the notification gets none).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f billing.db ]; then
  echo "billing.db not found — seed it first: uv run python scripts/seed_billing_db.py" >&2
  exit 1
fi

{
  printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"mcp-smoke","version":"0.1"}}}'
  printf '%s\n' '{"jsonrpc":"2.0","method":"notifications/initialized"}'
  printf '%s\n' '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'
  printf '%s\n' '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"revenue_summary","arguments":{}}}'
  sleep 3  # keep stdin open so the server can answer id 3 before EOF shuts it down
} | uv run python mcp_servers/billing_data.py
