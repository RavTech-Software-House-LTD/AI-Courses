#!/usr/bin/env python3
"""PostToolUse audit trail — appends one JSONL line per tool call (slide 30).

Pure telemetry: always exits 0, never blocks, and swallows its own errors —
an audit logger that can break the agent is worse than no audit logger.
Log lines land in logs/agent-audit.jsonl (gitignored), one JSON object per
line, ready for `jq`, grep, or shipping to a SIEM.
Test standalone:  .claude/hooks/audit_log.py < .claude/hooks/samples/post_edit.json
"""
import datetime
import json
import os
import sys


def target_of(tool_input: dict) -> str:
    return (
        tool_input.get("file_path")
        or tool_input.get("command", "")[:200]
        or tool_input.get("url", "")
        or ""
    )


def main() -> int:
    try:
        event = json.load(sys.stdin)
        project_dir = os.environ.get("CLAUDE_PROJECT_DIR", ".")
        log_dir = os.path.join(project_dir, "logs")
        os.makedirs(log_dir, exist_ok=True)
        line = {
            "ts": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "session_id": event.get("session_id", ""),
            "tool": event.get("tool_name", ""),
            "target": target_of(event.get("tool_input", {})),
        }
        with open(os.path.join(log_dir, "agent-audit.jsonl"), "a") as f:
            f.write(json.dumps(line) + "\n")
    except Exception:
        pass  # telemetry must never take the session down
    return 0


if __name__ == "__main__":
    sys.exit(main())
