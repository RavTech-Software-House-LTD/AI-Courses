#!/usr/bin/env node
// PreToolUse guard (JSON form) — denies edits to secrets, harness config and frozen history
// (Level 6 "Inputs & outputs — the contract").
//
// Contrast with guard-bash.sh: instead of `exit 2` + stderr, this one exits 0 and
// emits structured JSON on stdout — `hookSpecificOutput.permissionDecision` gives
// fine-grained control (allow | deny | ask | defer) plus a reason. No output = allow.
// settings.json `deny`/`ask` rules are still evaluated whatever the hook returns.
// Test standalone:  .claude/hooks/guard-writes.mjs < .claude/hooks/samples/pre_write_settings.json
import { readFileSync } from 'node:fs';

const REASON =
  'human-managed (CONTRACT.md: Never). Ask the human to make this change.';

function isProtected(rawPath) {
  const p = rawPath.replace(/\\/g, '/');
  const name = p.split('/').pop() ?? '';
  if (name.startsWith('.env')) return '.env files hold secrets';
  if (p.endsWith('.claude/settings.json')) return 'the agent may not edit its own permissions';
  if (/(^|\/)_bmad-output\//.test(p)) return '_bmad-output/ is frozen planning history';
  if (/(^|\/)dist\//.test(p)) return 'dist/ is build output — edit src/ and rebuild';
  return undefined;
}

let event;
try {
  event = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.stderr.write('BLOCKED by guard-writes hook: malformed hook input (failing closed).\n');
  process.exit(2);
}

const filePath = event.tool_input?.file_path ?? '';
const why = filePath ? isProtected(filePath) : undefined;
if (why) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: `${filePath} is protected: ${why} — ${REASON}`,
      },
    }) + '\n',
  );
}
process.exit(0);
