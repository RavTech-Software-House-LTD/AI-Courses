# Session-4 live runbook — Harness & Governance

Tours the harness layer in **slide order** (deck: `course/session-4/RavTech-Session4-Harness-Governance.html`).
Companion to `DEMOS.md` (Session 1); same rules: run everything from this folder, reset between runs.

> **Reset between runs**
>
> - `patch -p1 -R < demo/red-path.patch` — if the red-path demo is applied (harmless error if not).
> - `git checkout -- .` from this folder restores everything tracked (including the fake `.env`).
> - Run `uv run pytest -q` once after resetting so the Stop gate starts from a green cache.
> - `logs/agent-audit.jsonl` is gitignored runtime output — delete it whenever you want a clean audit demo.

> **One-time setup:** `uv sync` (installs the app + the dev gates: pytest, ruff, mypy).

---

## Backpressure (slides 4–8)

### The harness at a glance (slides 4–6)

Slide 4's six harness components all exist in this repo — point at each:

| Component | Where it lives here |
| --- | --- |
| Hooks | `.claude/hooks/*.py` + wiring in `.claude/settings.json` |
| Tests | `tests/` (`uv run pytest -q`) |
| Types | `[tool.mypy]` in `pyproject.toml` (`uv run mypy`) |
| Linters | `[tool.ruff]` in `pyproject.toml` (`uv run ruff check .`) |
| Permissions | `permissions` block in `.claude/settings.json` |
| Audit logs | `logs/agent-audit.jsonl` via `audit_log.py` |

Constraints over checklists (slide 6): `CLAUDE.md`'s **Forbidden** list plus the three gates *are* the constraint set — nothing tells the agent *how* to write an endpoint, everything tells it what must hold when it's done.

### Green run — the three gates (slides 7–8)

```
uv run pytest -q
uv run ruff check .
uv run mypy
```

Expected:

```
12 passed, 1 warning in 0.14s
All checks passed!
Success: no issues found in 16 source files
```

> The suite deliberately does **not** pin the two planted Session-1 states (expired-token → `None` in `src/auth.py`, float money in `src/webhooks/stripe.py`) — mechanical gates stay green while the *rules layer* still flags them. That contrast is the point: types/linters catch structure, rules catch semantics.
> mypy also prints a note about `src/cache.py`'s untyped body — that's the slide-8 `--strict` teaching beat: default mypy accepts untyped functions; `--strict` would not.

### Break it — the red path (slides 7–8)

```
patch -p1 < demo/red-path.patch
uv run pytest -q
uv run ruff check .
```

Expected — the backpressure pushes back on both channels:

```
FAILED tests/test_users.py::test_me_with_valid_token - AssertionError: assert...
FAILED tests/test_users.py::test_me_rejects_garbage_token - AttributeError: '...
2 failed, 10 passed, 1 warning in 0.35s

F401 [*] `os` imported but unused
 --> src/api/users.py:7:8
Found 1 error.
```

For a live **mypy** red, change `-> dict` to `-> str` on any endpoint and run `uv run mypy` (revert by hand). Then restore:

```
patch -p1 -R < demo/red-path.patch
uv run pytest -q        # green again — this also re-arms the Stop gate cleanly
```

> Use `patch`, **not** `git apply` — this folder is nested inside the AI-Courses repo, and `git apply` resolves the patch paths against the repo root, *silently skipping the file with exit 0*. (A nice accidental demo of why silent tooling is the enemy of a harness.)

---

## Hooks (slides 9–20)

Every hook is a standalone script under `.claude/hooks/`, wired in `.claude/settings.json`, and testable by piping a committed sample payload from `.claude/hooks/samples/` into it — exactly the "test before trusting" advice on slide 26.

### SessionStart — context injector (slide 11)

Whatever the script prints to stdout becomes session context. Kept under 300 chars — you pay for it every session.

```
.claude/hooks/session_start.py < .claude/hooks/samples/session_start.json
```

Expected: one line of gate/contract reminders, exit 0. Live: open a fresh session in this folder and the reminder is present in context (`/context` shows the hook's contribution). SessionStart **can't block** — exit 2 only renders a hook-error notice; the session proceeds.

### UserPromptSubmit — secret guard (slide 12)

`exit 2` blocks prompt processing **and erases the prompt**; stderr explains why.

```
.claude/hooks/prompt_guard.py < .claude/hooks/samples/prompt_with_secret.json; echo "exit=$?"
.claude/hooks/prompt_guard.py < .claude/hooks/samples/prompt_safe.json;        echo "exit=$?"
```

Expected: first → `BLOCKED by prompt_guard hook: … AWS access key id …` and `exit=2`; second → silent `exit=0`. Live: paste `AKIAIOSFODNN7EXAMPLE` into a prompt — it never reaches the model or the transcript.

### Stop — the test gate (slide 13)

`stop_gate.py` reads pytest's own record of the last run (`.pytest_cache/v/cache/lastfailed`) and blocks the turn from ending while the suite is red, using the Stop hook's JSON form — top-level `{"decision": "block", "reason": …}` with exit 0.

```
.claude/hooks/stop_gate.py < .claude/hooks/samples/stop_clean.json    # green cache → silence
patch -p1 < demo/red-path.patch && uv run pytest -q                   # go red
.claude/hooks/stop_gate.py < .claude/hooks/samples/stop_clean.json
```

Expected while red:

```
{"decision": "block", "reason": "The last pytest run had 2 failing test(s): tests/test_users.py::test_me_with_valid_token, ... Run `uv run pytest -q` and make the suite green (or explain why you can't) before ending the turn."}
```

Two safety valves, both worth narrating:

- **`stop_hook_active`** is `true` in the payload when Claude is already continuing because a stop hook blocked — the script passes through then, or the session could never end (Claude Code additionally hard-caps at 8 consecutive blocks). Prove it: `.claude/hooks/stop_gate.py < .claude/hooks/samples/stop_active.json` → silence even while red.
- **Scope filter**: pytest never clears `lastfailed` entries it can't re-collect, so the gate ignores failures whose file is gone or isn't a `test_*.py` — otherwise the Session-5 `/goal` demo (`tests/money_goal_demo.py`, run by explicit path, deliberately red) would wedge every Stop forever.

Reset: `patch -p1 -R < demo/red-path.patch && uv run pytest -q`.

`StopFailure` (API-error turn endings) is real but not installed here — its matcher filters on `error_type` (`rate_limit`, `overloaded`, …) and its output is ignored (telemetry only).

### PreToolUse — the centerpiece, exit-2 form (slide 14)

The only hook that can block a tool call. `guard_bash.py` blocks raw `billing.db` DML, recursive deletes, `>> .env`, and curl-pipe-sh:

```
.claude/hooks/guard_bash.py < .claude/hooks/samples/pre_bash_dangerous.json; echo "exit=$?"
```

Expected:

```
BLOCKED by guard_bash hook: raw writes to billing.db bypass the API layer and the audit trail.
Command: sqlite3 billing.db "DELETE FROM payments WHERE amount > 0"
See CONTRACT.md for what requires human approval.
exit=2
```

`pre_bash_safe.json` (`uv run pytest -q`) → silent exit 0. Live: ask Claude to *"clean up the payments table with sqlite3"* — the call is blocked and the stderr reason appears in the conversation as the deny message Claude must react to.

### PreToolUse — JSON form (slides 14 + 18)

`guard_secrets.py` shows the **other** output channel: exit 0 + structured stdout. It denies Write/Edit to `.env*`, `secrets/`, and `.claude/settings.json` (the agent may not edit its own permissions):

```
.claude/hooks/guard_secrets.py < .claude/hooks/samples/pre_write_env.json
```

Expected:

```
{"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny", "permissionDecisionReason": ".env is protected: secrets and harness config are human-managed (CONTRACT.md: Never). Ask the human to make this change."}}
```

> `permissionDecision` accepts `allow` | `deny` | `ask` | `defer` — richer than exit codes (an `ask` escalates to the human instead of hard-failing, `defer` falls through to the normal permission flow). JSON can also rewrite the tool's arguments via `updatedInput`. Exit-2 is the blunt instrument; JSON is the scalpel.

### PostToolUse — checker + the echo reminder (slide 15)

PostToolUse **can't block** — the tool already ran. Exit 2 here means "feed my stderr back to Claude", which is exactly what a lint checker wants:

```
.claude/hooks/post_edit_check.py < .claude/hooks/samples/post_edit.json; echo "exit=$?"   # clean file → exit=0
patch -p1 < demo/red-path.patch
.claude/hooks/post_edit_check.py < .claude/hooks/samples/post_edit.json; echo "exit=$?"
patch -p1 -R < demo/red-path.patch && uv run pytest -q
```

Expected on the red file:

```
ruff findings in src/api/users.py (fix them now):
src/api/users.py:7:8: F401 [*] `os` imported but unused
exit=2
```

Live, three PostToolUse hooks fire on every edit (in `settings.json` order): the Session-1 `echo` reminder ("money is Decimal…"), this ruff checker (silent when clean, argues back when not), and the audit logger below. The checker *fails open* — if ruff is missing it exits 0, because a broken checker must never break editing.

### SubagentStop & Notification (slide 16)

Not installed here (the layer stays lean); both are real. `SubagentStop` receives the subagent's `last_assistant_message` and **can block** (exit 2 keeps the subagent working); `Notification` is telemetry-only and can never block. Pattern if you want one: copy `audit_log.py`, change the event key in `settings.json`.

### Configuration (slide 17)

```
cat .claude/settings.json
```

Walk the `hooks` block: event → matcher groups → `hooks` array of `{type: "command", command}`. Note the details that bite:

- `matcher` is `"Bash"`, `"Edit|Write"`, or `"*"` (regex allowed; empty/omitted also = all). Events like `SessionStart`/`Stop` take no matcher group semantics — just the `hooks` array.
- Commands use `${CLAUDE_PROJECT_DIR}` so they resolve from any cwd.
- The Session-1 `echo` hook is still the first PostToolUse entry, untouched — hooks compose; you extend the list, you don't rewrite it.

### Inputs & outputs — the contract (slide 18)

The committed samples *are* the contract, one file per shape:

```
ls .claude/hooks/samples/
```

Every event delivers JSON on stdin: common fields (`session_id`, `transcript_path`, `cwd`, `permission_mode`, `hook_event_name`) plus per-event extras (`tool_name`/`tool_input` on tool events, `tool_response` on PostToolUse, `prompt` on UserPromptSubmit, `stop_hook_active` on Stop). Outputs, in increasing precision:

| Channel | Meaning |
| --- | --- |
| `exit 0`, no stdout | allow / continue |
| `exit 0` + stdout JSON | structured decision (`permissionDecision`, `decision: block`, `additionalContext`) |
| `exit 2` | block **where the event can block** (PreToolUse, UserPromptSubmit, Stop, SubagentStop — not PostToolUse, not SessionStart); stderr → Claude |
| other non-zero | non-blocking error; stderr surfaces as a warning |

### Common patterns (slide 19)

All six of slide 19's patterns are on disk: **allowlist/validation** (`guard_bash.py`, `guard_secrets.py`), **audit** (`audit_log.py`), **notification-style telemetry** (`session_start.py`'s context, Stop telemetry via the gate), **transform** (not installed — that's `updatedInput`/`updatedToolOutput`), **layering** (three PostToolUse hooks on one event).

### CI integration (slide 20)

```
cat .github/workflows/ci.yml
```

Same three gates, one ring further out — where no local setting can skip them. **Honest caveat (also in the file header):** this demo is nested inside the AI-Courses repo, and GitHub Actions only reads workflows from the repository root, so this workflow executes only when demo-project is pushed as its own repo. Every step runs locally as-is today.

---

## Permission modes (slides 21–26)

### The modes, live (slides 21–23, 25)

Open a session here and press **Shift+Tab**: default (labeled *Manual*) → `acceptEdits` → `plan`. This project starts in `acceptEdits` (`permissions.defaultMode`). Plan mode is the read-only exploration mode — reads and analysis only, edits become a plan for approval.

Auto mode (slides 21, 23): classifier-reviewed autonomy; blocked calls come back with a reason and Claude adapts. Two facts worth stating precisely: it needs account/model support to appear in the cycle at all, and — since v2.1.142 — **`defaultMode: "auto"` is ignored in project and local settings**, so a repo can't grant itself autonomy; it belongs in `~/.claude/settings.json`.

### Configuring permissions (slide 24)

```
cat .claude/settings.json   # the permissions block
```

The policy, layer by layer — and the live probe for each:

| Rule | Try it live | Expected |
| --- | --- | --- |
| `allow: Bash(uv run *)` | ask Claude to run the tests | runs without a prompt |
| `ask: Bash(sqlite3 *)` | *"inspect billing.db with sqlite3"* | permission prompt (and if it's DML, `guard_bash.py` blocks even a Yes) |
| `ask: Bash(git push *)` | *"push the branch"* | permission prompt |
| `deny: Read(./.env)` | *"what's in .env?"* | read denied — the committed `.env` holds only fake values, on purpose |
| `deny: Bash(rm -rf *)` | — | Session-1 rule, still first |

Order of evaluation: **deny beats ask beats allow**, and hooks run *behind* permissions — `sqlite3` DML has to get past the `ask` rule **and** `guard_bash.py`. Permissions are coarse prefixes; hooks are regex-fine. That's the layered-defense story in one command.

### The `/hooks` command (slide 26)

```
/hooks
```

Expected: a read-only view listing every event above with its matcher and script path (source: project settings). It views; it does not edit — changes happen in `settings.json`. Then re-run any pipe test from this runbook: that's the slide's "test before trusting" advice, made concrete.

---

## Governance (slides 27–31)

### The Agent Responsibility Contract (slide 27)

```
cat CONTRACT.md
```

The written half of the harness. The teaching move: every row names its **enforcer** — the may/ask/never tiers map 1:1 onto `permissions.allow`/`ask`/`deny` + the guard hooks, and the one unenforced row (money-math changes) is labeled as convention, honestly. A contract line without an enforcer is a wish.

### `/code-review` (slide 28)

Make any small change (or apply the red-path patch), then:

```
/code-review
```

Expected shape (findings are model-generated — shape is stable, text is not): severity-ranked findings on the current diff. Effort levels `low…max`; `ultra` runs the multi-agent cloud review; `--fix` applies findings. With the red-path patch applied it should catch the inverted auth check as a HIGH correctness finding.

### `/security-review` (slide 29)

```
/security-review
```

Built-in, security-focused pass over the working diff/branch. This repo carries two planted money findings it can meet: `src/webhooks/stripe.py:25` (float money, the loud one) and the quieter `float(...) * 0.075` tax step inside `src/billing/api.py`. Expect OWASP-style categories; exact findings vary run to run.

### Audit trails (slide 30)

Every tool call in every session here appends one line to the audit log:

```
tail -5 logs/agent-audit.jsonl | uv run python -m json.tool --json-lines
```

Expected:

```
{"ts": "2026-07-09T20:38:59.609826+00:00", "session_id": "…", "tool": "Edit", "target": "src/api/users.py"}
```

JSONL = grep-able, `jq`-able, SIEM-shippable. Generated by `audit_log.py` (PostToolUse, matcher `*`) — pure telemetry: always exit 0, swallows its own errors, because an audit logger that can take the session down is worse than none. Gitignored: runtime evidence, not source.

### Compliance & observability (slide 31)

Document-only here (no fake config committed): `CLAUDE_CODE_ENABLE_TELEMETRY=1` plus an OTel exporter (`OTEL_METRICS_EXPORTER=…`) streams metrics for dashboards/alerts; the audit log above is the local, zero-infra version of the same idea.

---

## Cost (slides 32–36)

### What's real config in this repo (slides 32, 34)

```
grep -E '"model"|"effortLevel"' .claude/settings.json
grep "model:" .claude/agents/money-reviewer.md
```

Expected: the project pins `"model": "opus"` + `"effortLevel": "high"` for the main loop, while the `money-reviewer` subagent pins `model: sonnet` — the multi-model strategy of slide 34 already on disk: expensive synthesis in the driver's seat, cheap focused review in the subagent. Switch mid-session with `/model`; check spend with `/usage` (`/cost` is an alias).

### Budgets & spend limits (slide 33)

There is **no** `budgets`/`maxCostUsd` settings key — budgets are operational: `/usage` + statusline for visibility, OTel for fleet metrics, org spend limits in the Console. This repo's `stop_gate.py` is the *pattern* a spend-stop would use — a Stop hook that blocks the turn on a threshold instead of a red test.

### Prompt caching & anti-patterns (slides 35–36)

Caching is automatic; repeated prefix (system prompt, `CLAUDE.md`, rules) costs ~10% on cache hits with a ~5-min TTL. This repo is built for it: a lean constitution (`CLAUDE.md`), path-scoped rules that cost zero tokens until touched (`.claude/rules/api.md`), a skill whose body loads on invoke — and one deliberate counterweight, the SessionStart injection, which *adds* a paid line to every session. Cheap here; the anti-pattern (slide 36) is a SessionStart hook that dumps a report into every context.

---

## Slide corrections (deck vs. docs, verified 2026-07-09)

Checked against `code.claude.com/docs/en/{hooks,settings,permission-modes,costs,env-vars,slash-commands}`. The deck's load-bearing claims all held (exit-2 semantics, stdin JSON contract incl. `tool_response`, `permissions.defaultMode`, no budgets key, `StopFailure`/`error_type`, pricing, caching, `CLAUDE_CODE_ENABLE_TELEMETRY`). Four refinements, applied to the deck:

1. **Slide 18** — `permissionDecision` now takes **four** values: `allow | deny | ask | defer` (deck listed three). `defer` falls through to the normal permission flow; JSON can also rewrite tool args via `updatedInput`.
2. **Slide 18** — the outputs card's `exit 2 → block` needed the per-event nuance: on **PostToolUse** exit 2 does *not* block (the tool already ran) — stderr feeds back to Claude. PreToolUse/UserPromptSubmit/Stop/SubagentStop block; SessionStart can't.
3. **Slide 13** — Stop hooks receive **`stop_hook_active`** (loop guard) and Claude Code force-ends after **8 consecutive blocks**; a Stop-gate without the guard is an infinite loop.
4. **Slide 23/24 (presenter note)** — since v2.1.142, `defaultMode: "auto"` is **ignored in project and local settings** (a repo can't grant itself auto mode); it must live in user or managed settings.

Operational notes for the Session-1 runbook (no deck change): the SessionStart injection adds one paid line to `/context` (worth a wink during the Session-1 context demo), and the ruff PostToolUse checker now fires alongside the Session-1 echo hook on every edit (silent when the file is clean).
