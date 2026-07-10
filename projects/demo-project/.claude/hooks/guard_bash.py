#!/usr/bin/env python3
"""PreToolUse guard (exit-2 form) — blocks dangerous shell for this billing API.

Contract (slide 14 / 18): event arrives as JSON on stdin; `exit 2` blocks the
tool call and stderr is fed back to Claude as the reason. `exit 0` allows.
Test standalone:  .claude/hooks/guard_bash.py < .claude/hooks/samples/pre_bash_dangerous.json
"""
import json
import re
import sys

RULES = [
    (
        r"sqlite3\s+\S*billing\.db.*\b(DROP|DELETE|UPDATE|INSERT|ALTER)\b",
        "raw writes to billing.db bypass the API layer and the audit trail",
    ),
    (
        r"(^|[;&|]\s*)rm\s+-\w*r\w*\b",
        "recursive delete (defense-in-depth behind the permissions deny rule)",
    ),
    (
        r">>?\s*\.env",
        "writing to .env — secrets are human-managed (CONTRACT.md: Never)",
    ),
    (
        r"curl[^|]*\|\s*(ba|z)?sh",
        "piping the network into a shell",
    ),
]


def main() -> int:
    try:
        event = json.load(sys.stdin)
    except json.JSONDecodeError:
        print("BLOCKED by guard_bash hook: malformed hook input (failing closed).", file=sys.stderr)
        return 2  # a security guard fails CLOSED on bad input
    command = event.get("tool_input", {}).get("command", "")
    for pattern, why in RULES:
        if re.search(pattern, command, re.IGNORECASE):
            print(
                f"BLOCKED by guard_bash hook: {why}.\n"
                f"Command: {command}\n"
                "See CONTRACT.md for what requires human approval.",
                file=sys.stderr,
            )
            return 2  # exit 2 = block the tool call, stderr -> Claude
    return 0  # exit 0 = allow


if __name__ == "__main__":
    sys.exit(main())
