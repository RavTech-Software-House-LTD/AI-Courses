# LEVEL8-WALKTHROUGH.md — Level 8 live runbook

**Autonomous Agent Teams, the cost of each paradigm & adoption — every deck concept, runnable on
this repo.** Copy-paste scripts so the instructor never improvises. Continues
[`LEVEL7-WALKTHROUGH.md`](LEVEL7-WALKTHROUGH.md) (background agents, CI, dynamic workflows) — the
cost comparison below reuses its headless scripts, `/goal` demo and `/money-sweep` workflow.
Other companions: [`DEMOS.md`](DEMOS.md) (Session 1), [`LEVEL5-WALKTHROUGH.md`](LEVEL5-WALKTHROUGH.md)
and [`LEVEL6-WALKTHROUGH.md`](LEVEL6-WALKTHROUGH.md).
Slide numbers refer to the **combined 8-Levels deck** (`course/syllabus/RavTech-All-Sessions-Combined.html`,
235 slides as of 2026-09-11: Level 8 = 215–235) — re-check against `.s-title` if slides move.

> ## ⟲ Reset between runs
> Same as Level 7: `git checkout -- src/ tests/`. The competing-hypotheses demo relies on the
> planted float-tax intermediate at `src/billing/api.py:34` — don't "fix" it outside a demo.

### Setup (once)

```bash
cd ~/repos/demo-project
uv sync
grep AGENT_TEAMS .claude/settings.json   # "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1"
```

Agent teams need an **interactive** Claude session (never `-p`); the env flag is already
committed in `.claude/settings.json`.

---

## Agent Teams (slides 217–227)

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
written into each agent's body is the collision-avoidance mechanism (slide 221's point,
made concrete). Shared "god" files (`src/auth.py`, `src/db.py`, `src/main.py`) belong to
the lead.

**Team demo paste-block** (slide 223 — the same prompt now shown on the slide's chat window) — a real, well-partitioned task on this repo
(expired tokens currently produce `{"error": …}` with HTTP 200):

```
Spawn an agent team for this feature: one teammate using the billing-dev agent type, one
using api-dev, one using qa-tester. Task — expired/invalid tokens must return proper
HTTP 401s: api-dev handles src/api/, src/admin/, src/middleware/; billing-dev handles the
billing route and the Stripe webhook; qa-tester extends tests/ to cover all five
validateToken() callers. src/auth.py, src/db.py and src/main.py are mine — message me
instead of editing them.
```

Watch: the shared task list (Ctrl+T), the agent panel (↑/↓ select, Enter to talk to a
teammate directly, `x` to stop one), teammate permission prompts bubbling up to the lead
session (approve them there — a teammate's *plan approval*, by contrast, is auto-granted by
the lead without review, so it is not a human gate),
teammates messaging each other via `SendMessage` (mailbox — delivered automatically, no
polling). Coordination state lives under `~/.claude/teams/{session-name}/` and
`~/.claude/tasks/{session-name}/` — session-derived, auto-generated, don't hand-edit.
Task claiming is file-locked.

**Competing hypotheses paste-block** (slide 225):

```
Invoice totals are off by fractions of a cent for some tenants. Spawn 3 teammates to
investigate competing hypotheses: (1) the tax computation in src/billing/api.py, (2) the
webhook amount path through src/webhooks/stripe.py and src/db.py, (3) a devil's advocate
arguing the bug is elsewhere. Have them message each other and try to DISPROVE each
other's theories, like a scientific debate. Report whatever consensus survives.
```

Expected survivor: hypothesis 1 — the float-tax intermediate at `src/billing/api.py:34`
(the sweep's verifier already proved the fraction-of-a-cent drift empirically).

**HITL checkpoints (slide 226), all docs-verified:** `TeammateIdle` / `TaskCreated` /
`TaskCompleted` hooks — **exit code 2 sends feedback and keeps the teammate working /
blocks the transition**; the agent panel steers or stops any teammate; teammate permission
prompts appear in the lead session and you approve them there (plan approvals are
auto-granted — not a gate). Treat teammates like junior engineers: review everything.

**Risks (slide 224):** each teammate is a full session — token cost scales linearly
(docs guidance: keep teams at 3–5, use Sonnet teammates); no session resumption of
in-process teammates; task status can lag. Not for production-critical work yet.

> **Status honesty:** the team prompts above are dry-run-documented, not captured runs —
> a live team needs an interactive session (the flag is committed; the demo runs in
> class). Everything else in this walkthrough (headless scripts, workflow run, red→green
> `/goal` cycle) executed for real on this repo.

## Cost comparison across the paradigms (slide 231, exercise 2)

Same job — the `src/` money audit — run four ways; the point is that the answer is the
same and the bill is not. Collect one row per run, then read the table aloud:

| Paradigm | Run | Where the number comes from |
|---|---|---|
| Headless `-p` | `scripts/money-audit-structured.sh` | `total_cost_usd` in the JSON envelope (`--output-format json`) |
| `/goal` | `/goal all tests in tests/money_goal_demo.py pass` | `/usage` after the goal clears (the Level 6 deny list still applies) |
| Dynamic workflow | `/money-sweep` (saved run) | `/workflows` → per-agent tokens; ~400K subagent tokens on the July run |
| Agent team | the 401 paste-block above, or the hypotheses block | `/usage` in the lead session — each teammate is a full session |

Expected shape (don't promise exact dollars — read your own `/usage`): headless < `/goal`
< workflow ≪ team. Say why: a team is N full contexts, a workflow is N narrow subagents,
`/goal` is one context looping, headless is one context once — the decision framework on
slide 209 restated in money.

## Adoption & ROI (slides 228–230) — narration only

Org-level content with no repo artifact, by nature. Anchor it to this project's arc:
**Pilot** = what this demo repo *is* (one project, everything tracked, S1→S5 layers
accreted honestly); **Rollout** = the `.claude/` layer as the transferable standard —
clone it into a second repo; **Scale** = the layer becomes an internal plugin. ROI
metrics (lead time ↓30–50%, cycle time ↓20–40%) are targets to *measure against the
pilot*, not promises — the anti-pattern list (slide 230) starts with skipping exactly
that measurement.

---

## Slide corrections (Level 8)

Verified against code.claude.com/docs (July 2026, re-checked 2026-09-11). No Level 8
corrections. Confirmed as stated: `TeammateIdle` / `TaskCreated` / `TaskCompleted` hooks with
exit-code-2 feedback semantics (slide 226). The three genuine corrections from the same
fact-check are Level 7 topics — see [`LEVEL7-WALKTHROUGH.md`](LEVEL7-WALKTHROUGH.md#slide-corrections).
