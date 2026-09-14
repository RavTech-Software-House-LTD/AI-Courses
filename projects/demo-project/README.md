# demo-billing-api

A deliberately small **multi-tenant SaaS billing API** (FastAPI) used as the live
demo project for the RavTech course *Agentic Engineering with Claude Code*. It
mirrors the running example in the Session-1 slides so each demo *is* the slide,
made real.

> **README vs CLAUDE.md (slide 29):** this file explains *what* the project is, for
> humans. [`CLAUDE.md`](CLAUDE.md) prescribes *how* the agent should work here, and
> is the file Claude loads every turn.

## What's inside
- `src/auth.py` — `validateToken()`, called from five other modules
  (`middleware`, `api/users`, `billing`, `admin`, `webhooks`). That fan-out is the
  slide-24 "missed callers" example.
- `src/db.py`, `src/cache.py` — import hubs ("god nodes") for the Graphify demo.
- `.claude/` — the real point of the project: a full context-engineering layer
  (`CLAUDE.md`, always-on + path-scoped rules, a skill, a custom agent, a command,
  `settings.json`, `.mcp.json`) plus a nested `src/billing/CLAUDE.md`.

## Run it
```bash
uv sync
uv run uvicorn src.main:app --reload   # then open http://127.0.0.1:8000/docs
```

## Demos
- [`DEMOS.md`](DEMOS.md) — per-concept live scripts for everything reproducible on
  this small repo (prompt engineering, Plan Mode, `/context`, rules, skills, MCP,
  subagents, `/compact`).
- [`SCALE-DEMOS.md`](SCALE-DEMOS.md) — the two demos that need a *large* repo:
  slide-24 missed-callers (narrated) and Graphify (live, on a big OSS checkout).
- [`LEVEL5-WALKTHROUGH.md`](LEVEL5-WALKTHROUGH.md) — the Level-5 ecosystem tour:
  the custom `billing-data` MCP server (+ raw JSON-RPC smoke test), `billing-audit` skill,
  arg-driven slash commands, the `bmad-autopilot` plugin + `agentnet-marketplace`, and the
  deck's slide corrections.
- [`LEVEL6-WALKTHROUGH.md`](LEVEL6-WALKTHROUGH.md) — the Level-6 harness tour:
  backpressure gates (pytest · ruff · mypy), the `.claude/hooks/` scripts, permissions,
  `CONTRACT.md`, audit log, CI.
- [`LEVEL7-WALKTHROUGH.md`](LEVEL7-WALKTHROUGH.md) — the Level-7 tour: `/goal` on a
  planted-red test, `/loop` + `.claude/loop.md`, headless scripts (`scripts/money-audit*.sh`),
  Claude GitHub Actions, the `/money-sweep` dynamic workflow, and the deck's slide corrections.
- [`LEVEL8-WALKTHROUGH.md`](LEVEL8-WALKTHROUGH.md) — the Level-8 tour: agent-team roles +
  paste-block prompts, the cost comparison across paradigms, and adoption & ROI.

## Growth across the course
- **S2 (spec-driven):** add a feature (e.g. coupons) from a written spec. *(not built yet)*
- **S3 (MCP / skills / plugins):** ✅ built — custom MCP server, project skill, arg-driven
  commands, plugin + local marketplace (see `LEVEL5-WALKTHROUGH.md`).
- **S4 (harness / governance):** ✅ built — tests, hooks, permissions, audit trail, CI
  (see `LEVEL6-WALKTHROUGH.md`).
- **S5 (workflows / agent teams):** ✅ built — `/goal`/`/loop` demos, headless scripts,
  Claude GitHub Actions, the `/money-sweep` workflow, team agents (see `LEVEL7-WALKTHROUGH.md` and `LEVEL8-WALKTHROUGH.md`).
