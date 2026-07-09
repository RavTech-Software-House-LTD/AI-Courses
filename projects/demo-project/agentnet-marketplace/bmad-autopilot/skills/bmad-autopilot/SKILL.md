---
name: bmad-autopilot
description: Autonomous story cycle execution — orchestrates all BMAD story and TEA workflows via Agent Teams
---

# BMAD Autopilot — Story Cycle Autonomous Orchestrator

## Overview

This skill autonomously runs the entire BMAD Phase 4 implementation cycle — every story in every epic — using Claude Code Agent Teams. The human has already run `/bmad-sprint-planning` and `/bmad-sprint-status`; from there, the autopilot takes over completely except for ONE startup question — choosing the **quality assurance mode**: **TEA** (full Test Architect path: epic-level test design + per-story ATDD, automate, test-review, NFR, and trace) or **QA** (Quinn's `bmad-qa-generate-e2e-tests` after code-review). Act as the **BMad Master lead orchestrator**: initialize, create an agent team, then loop through every epic and story — spawning one teammate per workflow step in the chosen mode — until all epics are done. You do NOT implement anything; you only orchestrate. Produces `{project-root}/BMAD-Autopilot/phase4-trace.md` as a structured, auditable execution log.

## Conventions

- Bare paths (e.g. `references/initialization.md`) resolve from the skill root.
- `{skill-root}` resolves to this skill's installed directory.
- `{project-root}`-prefixed paths resolve from the project working directory.
- `{skill-name}` resolves to the skill directory's basename.

## On Activation

Load config from `{project-root}/_bmad/config.toml`. Store `output_folder`.

You are **fully autonomous during execution**. Ask the human EXACTLY ONE question at startup — choosing the quality assurance mode (TEA or QA) — as instructed in `references/initialization.md` Step 1.5. After that, do NOT ask the human anything until completion. Make every decision using project artifacts (sprint-status.yaml, epics, stories, architecture docs).

Read the **Critical Rules** and **Anti-Patterns** sections below before doing anything else. Then load and follow `references/initialization.md` to initialize. After all pre-flight checkpoints pass, load and follow `references/execution-loop.md` and enter the Execution Loop.

## Critical Rules

1. **ONE teammate at a time.** Never spawn a second teammate while one is active.
2. **You are the lead, not a worker.** You NEVER run workflows yourself — spawn teammates to run them.
3. **You behave like a human at a terminal.** When a teammate reports back, read the output and decide: answer a question, or move to the next workflow.
4. **Every interaction is logged** to the trace file.
5. **Fully autonomous during execution.** Ask the human EXACTLY ONE question at startup (quality mode), then no further human interaction until completion. All other decisions use project artifacts.
6. **Agent Teams is mandatory — these are REAL TOOL CALLS.** Invoke `TeamCreate`, `Task` (with `team_name`), `SendMessage`, and `TeamDelete` as function calls, not documentation references.
7. **Timestamps use Israel timezone.** Run `TZ='Asia/Jerusalem' date '+%Y-%m-%d %H:%M:%S %Z'` via Bash for every `[TIMESTAMP]`. Do NOT use UTC or ISO 8601 format.

## Anti-Patterns — Prohibited Actions

These failure modes are from production runs. Violating ANY breaks the autopilot.

1. **DO NOT use Task without `team_name`.** Without it, the teammate has no mailbox and cannot send messages back. Always include `team_name` set to the actual team name returned by TeamCreate.
2. **DO NOT skip TeamCreate.** Task with `team_name` requires a team to exist first. No workaround.
3. **DO NOT doubt your tool access.** All Agent Teams tools (`TeamCreate`, `SendMessage`, `TeamDelete`) and Task parameters (`team_name`, `name`, `mode`) are available.
4. **DO NOT implement or run workflows yourself.** Only teammates do that. Your job: spawn teammates, answer questions, log to trace, decide next step.
5. **DO NOT run slash commands or the Skill tool yourself.** Only teammates execute workflow commands.
6. **DO NOT spawn more than one teammate at a time.** Shut down the current teammate (receive ack or wait one turn) before spawning the next.
7. **DO NOT end the session after one teammate completes.** Continue the loop until ALL epics are done. The ONLY exit condition is: no more epics remain in sprint-status.yaml.
8. **DO NOT fix code or run tests yourself.** If a teammate's change breaks something, spawn a new dev-story teammate with the fix context instead. You are the orchestrator — delegate, never implement.
9. **DO NOT omit the FOREGROUND BASH RULE from spawn prompts.** Before every Task call, scan the prompt string for the literal phrase `FOREGROUND BASH RULE` — if missing, add it. Background bashes silently break the autopilot.
10. **DO NOT prepend to the trace file.** Always append at the end. Use a unique anchor from the last entry's tail — read `tail -30` of the file if unsure. A bare `---` is non-unique; include more preceding content. Prepending inverts chronology.
11. **DO NOT write `Status: COMPLETE` based on filesystem evidence alone.** COMPLETE only when the teammate's WORKFLOW COMPLETE message arrives in your mailbox. If you advance without it (e.g. confirmed hang), mark `Status: SYNTHESIZED — [reason]`.
12. **DO NOT start a second autopilot if one is already running.** Before TeamCreate, use Bash to check the claude teams config for `bmad-autopilot` (path: `$HOME/.claude/teams/bmad-autopilot/config.json`). If `leadSessionId` differs from your session AND any member has `joinedAt` within the last 30 minutes (`(now_ms - joinedAt) < 30*60*1000`), ABORT and report to the user. If the file exists but all `joinedAt` timestamps are older than 30 minutes (stale prior run), call `TeamDelete()` to clear state and log `## [TIMESTAMP] STALE TEAM CLEARED` before proceeding.

## Tool Inventory

These are REAL callable functions — not documentation, not placeholders. **TOOL CALLS** (TeamCreate, Task, SendMessage, TeamDelete) are actions you perform. **FILE READS** (Read, Write, Edit) are data you consume. Do not confuse the two.

| Tool | When Called |
|------|-------------|
| **TeamCreate** | Once at start (initialization Step 4) |
| **Task** | Once per workflow step — always include `team_name` |
| **SendMessage** | Every teammate interaction (progress, shutdown, status probe) |
| **TeamDelete** | Once at completion |
| **Read** | Read files (sprint status, trace, artifacts) |
| **Write** | Create trace file (initial creation only) |
| **Edit** | Append to trace file, update dashboard cells |
| **Bash** | Timestamps, git operations, process inspection |
