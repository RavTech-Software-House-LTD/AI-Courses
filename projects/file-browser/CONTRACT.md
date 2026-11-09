# Agent Responsibility Contract — file-browser

> Level 6, "The Agent Responsibility Contract". Plain-English policy first;
> every row names the mechanism that enforces it. **A contract line without a
> hook or permission rule behind it is a wish, not a policy.**

## May do autonomously

| Action | Enforcer |
| --- | --- |
| Read any file in the repo except `.env*` | `permissions.deny: Read(./.env*)` |
| Edit `src/**`, `checks/**`, `mcp_servers/**`, docs | `permissions.defaultMode: acceptEdits` |
| Run `npm run *`, `npm test`, `npx oxlint`, `node --experimental-strip-types`, `npx playwright-cli` | `permissions.allow` — in Auto mode broad rules like `npm run *` are dropped and the classifier decides |
| Commit on a branch | default Bash permission (prompts in Manual mode; the Auto classifier decides in Auto) |

## Must ask a human first

| Action | Enforcer |
| --- | --- |
| `git push` | `permissions.ask: Bash(git push *)` — always prompts, even in Auto mode |
| `npm install` (changes the lockfile) | `permissions.ask: Bash(npm install *)` |
| Widening the `AppState` store beyond its declared fields (AD-6) | `.claude/rules/architecture.md` + `layer-reviewer` agent — advisory; the human approves the deviation note |

## Never (hard-blocked)

| Action | Enforcer |
| --- | --- |
| `rm -rf`, `npm publish` | `permissions.deny` **and** `.claude/hooks/guard-bash.sh` (exit 2) |
| `git push --force`, `curl … \| sh` | `.claude/hooks/guard-bash.sh` (exit 2) |
| Write to `.env*`, `.claude/settings.json`, `dist/**` | `.claude/hooks/guard-writes.mjs` (`permissionDecision: deny`) |
| Paste a live-looking secret into the conversation | `.claude/hooks/prompt-guard.mjs` (exit 2 — never reaches Claude, but the text still lands in the transcript) |
| Import React / `src/state` / `src/components` from `src/lib/**` | `.claude/hooks/post-edit-check.mjs` (exit 2 → agent fixes it) |
| `fetch`, `localStorage`, `createWritable`, … anywhere in `src/` | `.claude/hooks/post-edit-check.mjs` |
| End the turn while `npm test` or `oxlint --deny-warnings` is red | `.claude/hooks/stop-gate.mjs` (`decision: block`) |

## Accountability

- Every tool call — and every session end, auto-mode denial, subagent stop,
  compaction, team task and API failure — is appended to `logs/agent-audit.jsonl`
  by `.claude/hooks/audit-log.mjs` (gitignored; one JSON object per line).
- CI (`.github/workflows/ci.yml`) re-runs the same gates the Stop hook runs;
  `security-review.yml` runs the `/security-review` pass on every PR.
- Escalation: three consecutive red gates → stop and report, do not keep
  patching.
- Cost: no `settings.json` budget key exists — headless runs cap with
  `--max-budget-usd` (`scripts/spine-audit.sh`), interactive spend is monitored
  (`/usage`, statusline) and org spend limits sit above both.
