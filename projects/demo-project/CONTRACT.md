# Agent Responsibility Contract — demo-billing-api

The written half of the harness (Session 4, slide 27): what the agent may do on
its own, what needs a human, and what is off the table. Every rule names its
**enforcer** — a contract line without a hook or permission rule behind it is a
wish, not a policy.

## May do autonomously

| Action | Enforcer |
| --- | --- |
| Edit code under `src/` and `tests/` | `acceptEdits` default mode (`.claude/settings.json`) |
| Run the toolchain: `uv run …`, `uv sync` | `permissions.allow` |
| Read anything in the repo except secrets | `permissions.deny` carves out `.env` / `secrets/` |
| Create branches, run read-only git | default permission flow |

## Must ask a human first

| Action | Enforcer |
| --- | --- |
| `git push` anywhere | `permissions.ask: Bash(git push *)` |
| Any direct `sqlite3` invocation | `permissions.ask: Bash(sqlite3 *)` |
| Adding dependencies, changing API shapes, touching money math | convention — reviewed via diff (no mechanical gate; that's deliberate: the ask-tier is where human judgment lives) |

## Never (hard-blocked)

| Action | Enforcer |
| --- | --- |
| Read or write `.env` / `secrets/**` | `permissions.deny` (read) + `guard_secrets.py` (write) |
| `sqlite3`-CLI DML against `billing.db` (`DELETE`/`UPDATE`/`INSERT`/`DROP`/`ALTER`) | `guard_bash.py` → exit 2 (matches the `sqlite3` CLI form; DML via another client relies on the `ask`-tier + review) |
| `rm -rf` | `permissions.deny` + `guard_bash.py` (defense in depth — two layers) |
| Piping curl into a shell, appending to `.env` | `guard_bash.py` → exit 2 (single hook — no separate `deny` rule) |
| Edit `.claude/settings.json` (its own permissions) | `guard_secrets.py` → `permissionDecision: deny` |
| Paste live-looking secrets into the conversation | `prompt_guard.py` → exit 2 (prompt erased) |

## Accountability

- Every tool call is logged to `logs/agent-audit.jsonl` (`audit_log.py`, PostToolUse `*`).
- Definition of done = all three gates green: `uv run pytest -q` · `uv run ruff check .` · `uv run mypy`. The Stop hook (`stop_gate.py`) refuses to end a turn while the test suite is red.
- CI re-runs the same three gates on every push (`.github/workflows/ci.yml`).
- Humans review every diff; the agent never merges its own work.
