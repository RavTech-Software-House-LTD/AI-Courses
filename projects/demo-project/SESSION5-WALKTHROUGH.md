# SESSION5-WALKTHROUGH.md — Session-5 live runbook

**Dynamic Workflows, Background Agents & Agent Teams — every deck concept, runnable on
this repo.** Copy-paste scripts so the instructor never improvises. Companion to
[`DEMOS.md`](DEMOS.md) (Session 1), [`SESSION3-WALKTHROUGH.md`](SESSION3-WALKTHROUGH.md)
and [`SESSION4-WALKTHROUGH.md`](SESSION4-WALKTHROUGH.md).
All facts below were verified against the official docs (July 2026, Claude Code v2.1.205);
deviations from the deck are collected in [Slide corrections](#slide-corrections) at the end.
Slide numbers are anchored to the **49-slide deck as of 2026-07-27** — re-check them against
`.s-title` if slides are inserted, since numbers here drift the moment the deck grows.

> ## ⟲ Reset between runs (important)
> Session-5 demos consume planted states and edit files. Reset before re-running:
> ```bash
> git checkout -- src/ tests/     # restore planted states, keep new artifacts
> ```
> **Planted states (don't "fix" outside a demo):**
> - `src/webhooks/stripe.py:25` → money as `float` — the `/goal` and workflow target.
> - `src/billing/api.py:32` → float tax intermediate wrapped in `Decimal` — the workflow's
>   *non-obvious second hit* and the competing-hypotheses seed.
> - `tests/money_goal_demo.py` → **red by design** at baseline. It does *not* match
>   `test_*.py`, so a bare `uv run pytest` stays green (Session-4 gates unaffected);
>   it only runs when targeted explicitly.

### Setup (once)

```bash
cd ~/repos/demo-project
uv sync
uv run pytest -q                          # green (the red demo test is not collected)
uv run pytest tests/money_goal_demo.py -q # 1 failed — the planted /goal target
```

Headless demos run from a **plain terminal** (not inside a Claude session). The agent-team
demo needs the env flag already set in `.claude/settings.json` (see below).

---

## Out of the chair (slide 5)

Prose beat, no artifact: everything below runs **while you're not watching** — `/goal`
loops turns until a condition holds, `/loop` fires on a schedule, headless runs with no
human present, CI runs on GitHub's machines, workflows and teams fan out in the background.
Each mechanism gets its own demo on this repo.

## `/goal` — set it and forget it (slides 6–9)

The engine is the planted-red test. Show it red, set the goal, hand Claude the task,
watch the evaluator clear it.

```
uv run pytest tests/money_goal_demo.py -q     # ← red: money stored as float
```

In a Claude session:

```
/goal the money demo test passes: `uv run pytest tests/money_goal_demo.py -q` exits 0
```

```
Fix the money handling in src/webhooks/stripe.py per CLAUDE.md, then confirm the demo
test passes.
```

- After each turn a **small fast model (Haiku)** judges "condition met?" against the
  transcript — it runs no tools itself. Under the hood `/goal` is a session-scoped,
  prompt-based **Stop hook** (v2.1.139+).
- `/goal` with no args → status (turns + tokens). `/goal clear` → cancel (aliases:
  `stop`, `off`, `reset`, `cancel`).
- Verified on this repo: the fix (`Decimal(event["data"]["amount"]) / Decimal(100)`)
  flips the test to `1 passed`; `git checkout -- src/` replants it.
- **When `/goal` fits (slide 9):** verifiable completion + bounded scope + duration-tolerant.
  This demo has all three — "test exits 0" is exactly the kind of condition the evaluator
  can actually check.

## `/loop` — ongoing monitoring (slides 10–11)

Three forms, all real on this repo:

```
/loop 5m run `uv run pytest -q` and report one status line
```

```
/loop watch for edits under src/ and re-run the money checks when something changes
```

```
/loop
```

- **Interval + prompt** → fixed cron schedule (units `s/m/h/d`; seconds round up to
  1-minute cron granularity). **Prompt only** → Claude self-paces, 1 min–1 hr, and prints
  the chosen delay + reason each iteration. **Bare `/loop`** → runs this repo's
  [`.claude/loop.md`](.claude/loop.md) (project-level `loop.md` replaces the built-in
  maintenance prompt; it's written read-only, so it's safe to leave running during class).
- Stop with `Esc`. Recurring tasks **expire after 7 days** (fire once more, then delete
  themselves). Under the hood: `CronCreate` / `CronList` / `CronDelete` — ask "what
  scheduled tasks do I have?" to see them.

## `/goal` vs `/loop` (slide 12)

| Question | Answer | Use |
|---|---|---|
| Definite completion criterion? | yes → terminates when met | `/goal` |
| Ongoing, no end state? | yes → fires on schedule | `/loop` |

Compose: a `/loop` watches CI; when it spots a failure it can kick off the fix — the
deck's react pattern.

## Headless mode (slide 13)

Two committed scripts, both **run for real** on this repo (from a plain terminal):

```bash
scripts/money-audit.sh              # claude -p … --output-format json
scripts/money-audit-structured.sh   # claude -p … --json-schema '<schema>'
```

Observed output, first script (the `.result` field, abridged):

> Scanned all of `src/` for `float` used with money. **Two violations found:**
> `src/webhooks/stripe.py:25` (`float(event["data"]["amount"]) / 100.0`) and
> `src/billing/api.py:32` (`tax = float(...) * 0.075` — float rounding baked in *before*
> the `Decimal(tax)` wrap on line 33). **Not a violation:** `src/auth.py:21` —
> `expires_at: float` is a timestamp, not money.

The JSON envelope also carries `total_cost_usd` (~$0.46, 7 turns), `num_turns`,
`session_id` — everything a script needs to chain or bill.

Observed output, structured script (this **is** the stdout, schema-validated, no envelope):

```json
{ "clean": false,
  "violations": [
    { "file": "src/billing/api.py",  "line": 32, "snippet": "tax = float(sub[\"unit_price_cents\"]) * 0.075", "fix": "…Decimal end to end…" },
    { "file": "src/webhooks/stripe.py", "line": 25, "snippet": "amount = float(event[\"data\"][\"amount\"]) / 100.0", "fix": "…Decimal(…) / Decimal(100)…" } ] }
```

Talking points: `-p` = print mode, one turn and exit; `--output-format text|json|stream-json`
(+ `--include-partial-messages` for streaming); `--json-schema` makes the *answer itself*
schema-conformant (model retries on mismatch) — that's the structured-output lever for
pipelines. Headless composes with everything else: `claude -p "/goal …"` works too.
Background variant: `claude --bg "<prompt>"` starts a session that keeps running detached;
`claude agents` opens the agent view (`--json` for scripting).

> If run inside the course monorepo you'll see *"Ignoring 2 permissions.allow entries…
> workspace has not been trusted"* — run once interactively and accept trust, or demo from
> the standalone `~/repos/demo-project` clone.

## Safety in background operations (slide 14)

All four rails are in the committed scripts or settings — tour them:

- `--allowedTools "Read" "Grep" "Glob"` (in both scripts) — the *only* pre-approved tools;
  in `-p` mode nothing else runs, so the audit is structurally read-only.
- `--max-turns 15` — bounds iterations.
- `--max-budget-usd 1` — bounds dollars. **Observed live:** our first (cache-cold) run
  actually hit it — the JSON came back with `"errors": ["Reached maximum budget ($1)"]`.
  The rail fires for real; the warm re-run finished at $0.46.
- `.claude/settings.json` deny list (`rm -rf`, `.env` reads) + `--permission-mode` —
  the Session-4 harness carries into background runs.
- Never `--dangerously-skip-permissions` in automation without the full harness.

## GitHub Actions (slides 15–17)

Two committed workflows, matched input-by-input against the official docs page
(code.claude.com/docs/en/github-actions, action `anthropics/claude-code-action@v1`):

- [`.github/workflows/claude.yml`](.github/workflows/claude.yml) — the **@claude mention**
  pattern: comment `@claude fix this` on any issue/PR and Claude answers with analysis or
  a PR. No `prompt:` → interactive mode (auto-detected; there's no `mode:` input in v1).
- [`.github/workflows/claude-pr-review.yml`](.github/workflows/claude-pr-review.yml) —
  the **PR auto-review** pattern: `prompt:` present → automation mode; every
  opened/synchronized PR gets a review against this repo's CLAUDE.md money rules.

Setup story: `/install-github-app` (installs the GitHub App, writes the workflow, adds the
`ANTHROPIC_API_KEY` secret). Model and turn caps go through `claude_args:
"--model claude-sonnet-5 --max-turns 15"` — **all CLI flags pass through `claude_args`**.

> **These files are inert in the AI-Courses checkout** — GitHub only reads workflows at
> the repository root, and demo-project is a subfolder here. They execute in the
> standalone `~/repos/demo-project` clone pushed to GitHub. That's the honest live demo:
> open a PR there that adds a `float` price and watch the review flag it.

## External triggers & multi-model CI (slides 18–19) — narration only

- **Slack:** documented natively — mention `@Claude` in Slack with a bug report, get a PR
  back (docs: `/en/slack`). **Channels** (`/en/channels`) push events from
  Telegram/Discord/iMessage/custom webhooks into a session — the event-driven alternative
  to `/loop` polling. **Linear:** *not* a documented native trigger — it's an MCP
  connector; the honest phrasing is "any event source → webhook → `claude -p`" (see
  Slide corrections).
- **Multi-model CI:** each step picks its own model via `claude_args: "--model …"` —
  haiku triage → sonnet fix → opus `/security-review`, exactly the slide-19 shape. There's
  no dedicated orchestrator feature; it's composition, which is the teaching point.

## Dynamic Workflows (slides 20–30)

The committed artifact: [`.claude/workflows/money-sweep.js`](.claude/workflows/money-sweep.js)
— runnable as **`/money-sweep`** (named to avoid colliding with the Session-3
`billing-audit` *skill*, which audits DB *data*; this audits *code*).

Anatomy tour (open the file — it's 130 lines of plain JavaScript):

- `export const meta = { name, description, phases }` — what the approval dialog shows.
- **Scan** — one haiku `agent()` with a `schema` (structured output: the model must return
  `{files: […]}`, retrying on mismatch).
- **Audit** — `parallel()` of three dimension agents (float-money / auth / Decimal-edge).
  A deliberate **barrier**: findings are deduped across dimensions before paying for
  verification.
- **Verify** — `pipeline()` sends each finding to its own adversarial skeptic
  independently, no barrier — the bulk-migration pattern (slide 27) in miniature.
- **Synthesize** — one agent merges confirmed findings into a report; `log()` narrates.
- Branching, dedupe, caps are **plain JS** (`filter`, `Set`, `slice`) — no imports, the
  primitives (`agent`, `parallel`, `pipeline`, `phase`, `log`, `args`) are globals.

Invocation forms (slide 23):

```
ultracode: audit the billing code paths for money-safety violations and adversarially
verify every finding
```

```
/money-sweep                      # the saved script; optional filter: /money-sweep src/webhooks
```

Approve at the plan-style checkpoint (**View raw script** shows the JS), then watch with
`/workflows` — phases, per-agent tokens, drill-in; `s` saves a run you like to
`.claude/workflows/` (that's how this file got here conceptually); `/deep-research` is the
bundled example.

**Exercised for real on this repo** (July 2026): 9 agents, 4 phases, ~2.7 minutes,
~400K subagent tokens. Result: **3 confirmed findings** —

1. `src/webhooks/stripe.py:25` — the planted float (Critical).
2. `src/billing/api.py:32` — the *disguised* float-tax intermediate, sitting under a
   "good example" comment (High). One skeptic verified it **empirically**: for
   `unit_price_cents=1999` the float path yields `149.92499999999998…` instead of `149.925`.
3. `src/db.py:25` — `record_payment()` enforces no type at the fan-in point (Medium) —
   a genuine discovery neither plant intended.

That's the whole pitch in one run: the parallel fan-out found what a single pass misses,
and the verify stage killed nothing here but *proved* each hit against the code.

Costs & limits talking points (slide 30, all docs-verified): ~16 concurrent
(`min(16, cores−2)`), **1,000 agents lifetime per run** (runaway backstop), resume within
the same session (completed agents replay from cache), `Large workflow` advisory at >25
agents or >1.5M projected tokens (v2.1.203+), size guideline in `/config`.

## Workflow vs `/goal` vs Agent Team (slide 28)

On this repo: one condition ("the money test passes") → `/goal`. Many files × same
question (the money sweep) → **workflow**. Cross-functional feature with negotiation
(the 401 refactor below) → **agent team**. Monitor the suite → `/loop`. When in doubt,
start with `/goal`.

## Agent Teams (slides 31–40)

**Config committed:** `.claude/settings.json` sets
`"CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1"` (experimental, off by default — the env var
is the only switch). **Roles committed** in `.claude/agents/`: teammates can reuse
subagent definitions (`tools` + `model` honored; the body is appended to the teammate's
system prompt):

| Agent | Owns | Never edits |
|---|---|---|
| `billing-dev` | `src/billing/`, `src/webhooks/` | shared files, others' zones |
| `api-dev` | `src/api/`, `src/admin/`, `src/middleware/` | 〃 |
| `qa-tester` | `tests/` | any `src/` (files failures to the owner) |
| `money-reviewer` (Session 1!) | — read-only | everything |

Teammates share one working tree — **no worktree isolation** — so the ownership contract
written into each agent's body is the collision-avoidance mechanism (slide 35's point,
made concrete). Shared "god" files (`src/auth.py`, `src/db.py`, `src/main.py`) belong to
the lead.

**Team demo paste-block** (slide 37 — the same prompt now shown on the slide's chat window) — a real, well-partitioned task on this repo
(expired tokens currently produce `{"error": …}` with HTTP 200):

```
Spawn an agent team for this feature: one teammate using the billing-dev agent type, one
using api-dev, one using qa-tester. Task — expired/invalid tokens must return proper
HTTP 401s: api-dev handles src/api/, src/admin/, src/middleware/; billing-dev handles the
billing route and the Stripe webhook; qa-tester extends tests/ to cover all five
validateToken() callers. src/auth.py, src/db.py and src/main.py are mine — message me
instead of editing them. Require plan approval for billing-dev before it edits anything.
```

Watch: the shared task list (Ctrl+T), the agent panel (↑/↓ select, Enter to talk to a
teammate directly, `x` to stop one), plan-approval request arriving at the lead,
teammates messaging each other via `SendMessage` (mailbox — delivered automatically, no
polling). Coordination state lives under `~/.claude/teams/{session-name}/` and
`~/.claude/tasks/{session-name}/` — session-derived, auto-generated, don't hand-edit.
Task claiming is file-locked.

**Competing hypotheses paste-block** (slide 39):

```
Invoice totals are off by fractions of a cent for some tenants. Spawn 3 teammates to
investigate competing hypotheses: (1) the tax computation in src/billing/api.py, (2) the
webhook amount path through src/webhooks/stripe.py and src/db.py, (3) a devil's advocate
arguing the bug is elsewhere. Have them message each other and try to DISPROVE each
other's theories, like a scientific debate. Report whatever consensus survives.
```

Expected survivor: hypothesis 1 — the float-tax intermediate at `src/billing/api.py:32`
(the sweep's verifier already proved the fraction-of-a-cent drift empirically).

**HITL checkpoints (slide 40), all docs-verified:** `TeammateIdle` / `TaskCreated` /
`TaskCompleted` hooks — **exit code 2 sends feedback and keeps the teammate working /
blocks the transition**; the agent panel steers or stops any teammate; per-teammate plan
approval (demoed above). Treat teammates like junior engineers: review everything.

**Risks (slide 38):** each teammate is a full session — token cost scales linearly
(docs guidance: keep teams at 3–5, use Sonnet teammates); no session resumption of
in-process teammates; task status can lag. Not for production-critical work yet.

> **Status honesty:** the team prompts above are dry-run-documented, not captured runs —
> a live team needs an interactive session (the flag is committed; the demo runs in
> class). Everything else in this walkthrough (headless scripts, workflow run, red→green
> `/goal` cycle) executed for real on this repo.

## Adoption & ROI (slides 42–44) — narration only

Org-level content with no repo artifact, by nature. Anchor it to this project's arc:
**Pilot** = what this demo repo *is* (one project, everything tracked, S1→S5 layers
accreted honestly); **Rollout** = the `.claude/` layer as the transferable standard —
clone it into a second repo; **Scale** = the layer becomes an internal plugin. ROI
metrics (lead time ↓30–50%, cycle time ↓20–40%) are targets to *measure against the
pilot*, not promises — the anti-pattern list (slide 44) starts with skipping exactly
that measurement.

---

## Slide corrections

Verified against code.claude.com/docs and Claude Code v2.1.205, July 2026. The deck held
up well — its presenter notes already fixed the big drifts. Three genuine corrections:

1. **Slide 10 — `/proactive` alias: not documented.** The scheduled-tasks page
   (`/en/scheduled-tasks`) defines `/loop` as a bundled skill with no `/proactive` alias.
   Drop the alias claim. (The 7-day expiry on the same slide **is** correct — recurring
   tasks fire one final time and delete themselves.)
2. **Slide 26 — `maxCostUsd`: no such workflow option.** The workflows page
   (`/en/workflows`) documents no USD cap; the script-level `budget` global is a **token**
   target (agents throw once it's exhausted — that half of slide 30 is right). Documented
   cost controls are: the `/config` size guideline (small/medium/large), per-stage model
   routing, the 16-concurrent/1,000-lifetime caps, and the `Large workflow` advisory
   (>25 agents or >1.5M projected tokens, v2.1.203+). Replace "`budget`, `maxCostUsd`"
   with "token `budget` + size guideline"; USD caps exist only in headless
   (`--max-budget-usd`).
3. **Slide 18 — Linear is not a native trigger.** Slack is (`/en/slack`: @Claude in
   Slack → PR), and **Channels** (`/en/channels`: Telegram/Discord/iMessage/webhooks) plus
   **Routines** (GitHub-event triggers) are the documented event paths. Linear exists only
   as an MCP connector. Reword the Linear card to "issue tracker → webhook → headless".

Presenter notes worth adding (deck is right, but version nuance matters live):

- **Slide 14 — `--max-budget-usd` is real** (v2.1.205 CLI has it; it fired during our
  test run) but it's missing from the docs' CLI reference — expect students who check the
  docs to challenge it.
- **Slide 14 — `claude kill` / `claude stop <id>`** are documented on `/en/agent-view`
  exactly as the slide says (`kill` = alias for `stop`), but in the v2.1.205 build these
  subcommands aren't exposed in `claude --help`; background sessions are managed from the
  `claude agents` view (`--json` for scripting). Demo with `claude agents`, not `claude kill`.
- **Slides 22/30 fan-out numbers** confirmed verbatim: `min(16, cores−2)` concurrent,
  1,000 lifetime. **Slides 6/20/23/37 version claims** all confirmed: `/goal` v2.1.139+,
  workflows v2.1.154+ (GA, all paid plans, Pro via `/config`), `workflow`→`ultracode`
  keyword change at v2.1.160, teams without TeamCreate as of v2.1.178.
- **Slides 7–8 evaluator** confirmed: small fast model (Haiku), judges the transcript
  only, session-scoped Stop-hook mechanism; `Notification` hook types `agent_completed` /
  `agent_needs_input` exist as stated. **Slide 40 hooks** confirmed: `TeammateIdle` /
  `TaskCreated` / `TaskCompleted` with exit-code-2 feedback semantics.
