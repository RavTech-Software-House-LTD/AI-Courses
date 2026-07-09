#!/usr/bin/env python3
"""Stop gate — refuses to end the turn while the test suite is red (slide 13).

Reads pytest's own record of the last run (.pytest_cache/v/cache/lastfailed:
written on failure, cleared on success). Blocking uses the Stop hook's JSON
form: top-level {"decision": "block", "reason": ...} on stdout with exit 0.

Loop guard: `stop_hook_active` is true when Claude is already continuing
because a stop hook blocked — pass through then, or the session can never
end. (Claude Code also hard-caps at 8 consecutive blocks.)
Test standalone:  .claude/hooks/stop_gate.py < .claude/hooks/samples/stop_clean.json
"""
import json
import os
import sys
from pathlib import Path


def main() -> int:
    event = json.load(sys.stdin)
    if event.get("stop_hook_active"):
        return 0  # already continuing because of us — never block twice
    project_dir = Path(os.environ.get("CLAUDE_PROJECT_DIR", "."))
    lastfailed = project_dir / ".pytest_cache" / "v" / "cache" / "lastfailed"
    if not lastfailed.is_file():
        return 0  # pytest never ran, or last run was green
    try:
        failed = json.loads(lastfailed.read_text())
    except Exception:
        return 0
    # Scope the gate to the default suite: pytest never clears lastfailed
    # entries it can't re-collect, so a deleted test file — or a deliberately
    # uncollected one like tests/money_goal_demo.py (the Session-5 /goal demo,
    # run by explicit path) — would otherwise block every Stop forever.
    failed = [
        nodeid
        for nodeid in failed
        if (path := project_dir / nodeid.split("::")[0]).is_file()
        and path.name.startswith("test_")
    ]
    if not failed:
        return 0
    names = ", ".join(failed[:3])
    print(
        json.dumps(
            {
                "decision": "block",
                "reason": (
                    f"The last pytest run had {len(failed)} failing test(s): {names}. "
                    "Run `uv run pytest -q` and make the suite green (or explain why "
                    "you can't) before ending the turn."
                ),
            }
        )
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
