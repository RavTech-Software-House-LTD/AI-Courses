#!/usr/bin/env node
// UserPromptSubmit guard — blocks prompts that paste a live-looking secret (Level 6 "UserPromptSubmit").
//
// Contract: `exit 2` stops the prompt reaching Claude (its text still lands in the transcript); stderr explains why.
// `exit 0` lets the prompt through. Nothing is printed on the allow path: stdout
// is parsed by Claude Code (plain text becomes context), it is not a log.
// Test standalone:  .claude/hooks/prompt-guard.mjs < .claude/hooks/samples/prompt_with_secret.json
import { readFileSync } from 'node:fs';

const SECRET_PATTERNS = [
  [/AKIA[0-9A-Z]{16}/, 'AWS access key id'],
  [/sk_live_[0-9a-zA-Z]{16,}/, 'Stripe live secret key'],
  [/-----BEGIN (RSA |EC )?PRIVATE KEY-----/, 'private key material'],
  [/ghp_[0-9A-Za-z]{36}/, 'GitHub personal access token'],
];

let event;
try {
  event = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.stderr.write('BLOCKED by prompt-guard hook: malformed hook input (failing closed).\n');
  process.exit(2); // a security guard fails CLOSED on bad input
}

const prompt = event.prompt ?? '';
for (const [pattern, label] of SECRET_PATTERNS) {
  if (pattern.test(prompt)) {
    process.stderr.write(
      `BLOCKED by prompt-guard hook: the prompt contains what looks like a ${label}. ` +
        'Secrets must never enter the conversation (they would be stored in the transcript). Redact it and resend.\n',
    );
    process.exit(2); // exit 2 = block: the prompt never reaches Claude
  }
}
process.exit(0);
