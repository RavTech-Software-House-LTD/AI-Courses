#!/usr/bin/env python3
"""PreToolUse guard (JSON form) — denies edits to secrets and harness config.

Contrast with guard_bash.py: instead of `exit 2` + stderr, this one exits 0 and
emits structured JSON on stdout — `hookSpecificOutput.permissionDecision` gives
fine-grained control (allow | deny | ask | defer) plus a reason (slide 18).
Test standalone:  .claude/hooks/guard_secrets.py < .claude/hooks/samples/pre_write_env.json
"""
import json
import posixpath
import sys

PROTECTED = (
    "secrets and harness config are human-managed (CONTRACT.md: Never). "
    "Ask the human to make this change."
)


def is_protected(path: str) -> bool:
    norm = path.replace("\\", "/")
    name = posixpath.basename(norm)
    if name.startswith(".env"):
        return True  # .env, .env.local, ...
    if "/secrets/" in norm or norm.startswith("secrets/"):
        return True
    if norm.endswith(".claude/settings.json"):
        return True  # the agent may not edit its own permissions
    return False


def main() -> int:
    try:
        event = json.load(sys.stdin)
    except json.JSONDecodeError:
        print("BLOCKED by guard_secrets hook: malformed hook input (failing closed).", file=sys.stderr)
        return 2  # a security guard fails CLOSED on bad input
    path = event.get("tool_input", {}).get("file_path", "")
    if path and is_protected(path):
        print(
            json.dumps(
                {
                    "hookSpecificOutput": {
                        "hookEventName": "PreToolUse",
                        "permissionDecision": "deny",
                        "permissionDecisionReason": f"{path} is protected: {PROTECTED}",
                    }
                }
            )
        )
    return 0  # JSON on stdout carries the decision; no output = allow


if __name__ == "__main__":
    sys.exit(main())
