#!/usr/bin/env node
// SessionStart context injector — whatever this prints becomes context (Level 6 "SessionStart & SessionEnd").
//
// Kept short on purpose: this text is paid for at the start of every session — and
// it fires again on /resume, /clear and /compact (`source` says which). Keep it
// STABLE too: it sits in the cached prompt prefix (Level 6 "Prompt caching").
// SessionStart cannot block (exit 2 only surfaces a notice); it loads context.
// Test standalone:  .claude/hooks/session-start.mjs < .claude/hooks/samples/session_start.json
process.stdout.write(
  '[file-browser harness] Gates: `npm run check` (tsc -b · oxlint --deny-warnings · checks/adapter-parity.ts) ' +
    'must be green before work is done — the Stop hook enforces the parity + lint gate. ' +
    'src/lib never imports React/state/components; `kind` is the only folder/file test; ' +
    'no fetch/storage/writes. Every tool call is audit-logged to logs/agent-audit.jsonl. ' +
    'Responsibilities: CONTRACT.md.\n',
);
