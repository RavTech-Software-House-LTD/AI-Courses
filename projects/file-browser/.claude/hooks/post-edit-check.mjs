#!/usr/bin/env node
// PostToolUse checker — backpressure on every edited source file (Level 6 "PostToolUse", "Types & linters as backpressure").
//
// PostToolUse cannot un-run the tool: `exit 2` here does NOT block — it feeds
// stderr back to Claude, which then fixes the finding. Silent on a clean file.
// Three checks the type-checker cannot make:
//   1. layer boundary — a file under src/lib/ importing react / src/state / src/components
//   2. banned browser APIs anywhere under src/ (AD-12: no network, storage, writes)
//   3. a hex colour literal in any stylesheet other than tokens.css (AD-11)
// plus oxlint on .ts/.tsx (fails OPEN if oxlint is unavailable — a broken checker must never break editing).
// Test standalone:  .claude/hooks/post-edit-check.mjs < .claude/hooks/samples/post_edit_lib.json
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
let event;
try {
  event = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0); // not a security guard: fail open
}

const raw = event.tool_input?.file_path ?? '';
if (!raw) process.exit(0);
const abs = path.isAbsolute(raw) ? raw : path.join(projectDir, raw);
const rel = path.relative(projectDir, abs).replace(/\\/g, '/');
if (!rel.startsWith('src/') || !existsSync(abs)) process.exit(0);

const text = readFileSync(abs, 'utf8');
const findings = [];

// 1 — dependency direction (src/lib/CLAUDE.md, .claude/rules/architecture.md §1)
if (rel.startsWith('src/lib/') && /\.(ts|tsx)$/.test(rel)) {
  const upward = [
    [/from\s+['"]react(-dom)?(\/[^'"]*)?['"]/, 'react'],
    [/from\s+['"][^'"]*\/state\//, 'src/state/'],
    [/from\s+['"][^'"]*\/components\//, 'src/components/'],
  ];
  for (const [re, what] of upward) {
    if (re.test(text)) findings.push(`layer boundary: ${rel} imports ${what} — src/lib/ must stay framework-free (see src/lib/CLAUDE.md).`);
  }
}

// 2 — banned APIs (AD-12)
if (/\.(ts|tsx)$/.test(rel)) {
  const banned = /\b(fetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|indexedDB|createWritable|showSaveFilePicker|removeEntry)\b/;
  const m = text.match(banned);
  if (m) findings.push(`banned API: ${rel} uses \`${m[1].trim()}\` — no network, persistence or writes (AD-12, CLAUDE.md §1).`);
}

// 3 — hard-coded colours (AD-11)
if (rel.endsWith('.css') && !rel.endsWith('tokens.css')) {
  const m = text.match(/#[0-9a-fA-F]{3,8}\b/);
  if (m) findings.push(`hard-coded colour ${m[0]} in ${rel} — read it through var(--token) from src/styles/tokens.css (AD-11).`);
}

// 4 — oxlint (fails open)
if (/\.(ts|tsx)$/.test(rel)) {
  try {
    const r = spawnSync('npx', ['oxlint', '--deny-warnings', rel], { cwd: projectDir, encoding: 'utf8', timeout: 60_000 });
    if (r.status !== 0 && r.status !== null && !r.error) {
      findings.push(`oxlint findings in ${rel}:\n${(r.stdout + r.stderr).trim().split('\n').slice(0, 25).join('\n')}`);
    }
  } catch {
    /* fail open */
  }
}

if (findings.length) {
  process.stderr.write(`post-edit-check: fix these now (the edit already happened):\n- ${findings.join('\n- ')}\n`);
  process.exit(2); // stderr -> Claude as feedback
}
process.exit(0);
