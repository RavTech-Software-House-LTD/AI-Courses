#!/usr/bin/env node
// Stop gate — refuses to end the turn while the fast gates are red (Level 6 "Stop & StopFailure").
//
// Runs the two sub-second gates: the parity check (`npm test`) and
// `oxlint --deny-warnings`. Blocking uses the Stop hook's JSON form: top-level
// {"decision":"block","reason":...} on stdout with exit 0. `tsc -b` is left to
// `npm run check` / CI because it is too slow for a per-turn hook.
//
// Loop guard: the Stop input carries `stop_hook_active` — true when Claude is
// already continuing because a Stop hook blocked. Exit early on it, or a red gate
// Claude cannot fix would block forever; Claude Code's own cap (8 consecutive
// blocks, then it ends the turn anyway) is the backstop. This is the same
// contract /goal is built on (a session-scoped prompt-based Stop hook), and the
// teammate-level twin is TeammateIdle (exit 2 = feedback, keep working).
// Test standalone:  .claude/hooks/stop-gate.mjs < .claude/hooks/samples/stop_clean.json
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

let event = {};
try {
  event = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  /* fall through with an empty event */
}
if (event.stop_hook_active) process.exit(0);

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const gates = [
  ['parity check', 'node', ['--experimental-strip-types', 'checks/adapter-parity.ts']],
  ['oxlint --deny-warnings', 'npx', ['oxlint', '--deny-warnings']],
];

const red = [];
for (const [name, cmd, args] of gates) {
  const r = spawnSync(cmd, args, { cwd: projectDir, encoding: 'utf8', timeout: 45_000 });
  if (r.error) continue; // tool missing: fail open, never wedge the session
  if (r.status !== 0) {
    const tail = (r.stdout + r.stderr).trim().split('\n').filter((l) => /FAIL|error|×|warning/i.test(l)).slice(0, 4).join(' | ');
    red.push(`${name} is red${tail ? ` (${tail})` : ''}`);
  }
}

if (red.length) {
  process.stdout.write(
    JSON.stringify({
      decision: 'block',
      reason: `${red.join('; ')}. Run \`npm run check\`, make the gates green (or explain why you cannot) before ending the turn.`,
    }) + '\n',
  );
}
process.exit(0);
