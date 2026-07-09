#!/usr/bin/env python3
"""PostToolUse checker — lints every edited .py file with ruff (backpressure).

PostToolUse can't un-run the tool (slide 15): `exit 2` here does NOT block —
it feeds stderr back to Claude, which then fixes the lint findings. Silent on
a clean file. Fails open (exit 0) if ruff is unavailable: a broken checker
must never break editing.
Test standalone:  .claude/hooks/post_edit_check.py < .claude/hooks/samples/post_edit.json
"""
import json
import os
import subprocess
import sys


def main() -> int:
    event = json.load(sys.stdin)
    path = event.get("tool_input", {}).get("file_path", "")
    if not path.endswith(".py") or not os.path.isfile(path):
        return 0
    project_dir = os.environ.get("CLAUDE_PROJECT_DIR", ".")
    try:
        result = subprocess.run(
            ["uv", "run", "ruff", "check", "--output-format", "concise", path],
            capture_output=True,
            text=True,
            cwd=project_dir,
            timeout=60,
        )
    except Exception:
        return 0  # fail open: never break editing because the linter is missing
    if result.returncode != 0:
        print(
            f"ruff findings in {path} (fix them now):\n{result.stdout}{result.stderr}",
            file=sys.stderr,
        )
        return 2  # stderr -> Claude as feedback (the edit itself already happened)
    return 0


if __name__ == "__main__":
    sys.exit(main())
