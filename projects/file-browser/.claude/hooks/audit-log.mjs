#!/usr/bin/env node
// Audit trail — appends one JSONL line per event (Level 6 "PostToolUse" / "Audit trails"; Level 8 "Observer agents").
//
// One script, nine events: PostToolUse (matcher *), SessionEnd, PermissionDenied, SubagentStop,
// PreCompact, TaskCreated, TaskCompleted, TeammateIdle, StopFailure — see .claude/settings.json.
// Pure telemetry: always exits 0, never blocks, swallows its own errors — an audit logger that
// can break the agent is worse than no audit logger. Lines land in logs/agent-audit.jsonl (gitignored).
// `detail` picks up the event-specific field: StopFailure `error`, SessionEnd `reason`,
// PermissionDenied `reason`, SubagentStop `agent_type`, TeammateIdle `teammate_name`, TaskCompleted `task_subject`.
// Test standalone:  .claude/hooks/audit-log.mjs < .claude/hooks/samples/stop_failure.json && tail -1 logs/agent-audit.jsonl
import { readFileSync, mkdirSync, appendFileSync } from 'node:fs';
import path from 'node:path';

try {
  const event = JSON.parse(readFileSync(0, 'utf8'));
  const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const logDir = path.join(projectDir, 'logs');
  mkdirSync(logDir, { recursive: true });
  const input = event.tool_input ?? {};
  const line = {
    ts: new Date().toISOString(),
    session_id: event.session_id ?? '',
    event: event.hook_event_name ?? '',
    tool: event.tool_name ?? '',
    target: input.file_path ?? (input.command ?? '').slice(0, 200) ?? input.url ?? '',
    detail:
      event.error ??
      event.reason ??
      event.agent_type ??
      event.teammate_name ??
      event.task_subject ??
      undefined, // JSON.stringify drops undefined
  };
  appendFileSync(path.join(logDir, 'agent-audit.jsonl'), JSON.stringify(line) + '\n');
} catch {
  /* telemetry must never take the session down */
}
process.exit(0);
