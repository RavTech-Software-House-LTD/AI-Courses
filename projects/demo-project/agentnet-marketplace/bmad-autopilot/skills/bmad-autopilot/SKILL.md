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
6. **Agent Teams is how you orchestrate — spawn via real tool calls.** The team forms automatically when you spawn your first teammate (no setup call). Spawn teammates with `Task`, coordinate with `SendMessage`, and end a teammate with a `shutdown_request` — real function calls, not documentation references. (`TeamCreate`/`TeamDelete` were removed in Claude Code v2.1.178; teams now auto-form and auto-clean-up. Requires `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS`, set in this project's `.claude/settings.json`.)
7. **Timestamps use Israel timezone.** Run `TZ='Asia/Jerusalem' date '+%Y-%m-%d %H:%M:%S %Z'` via Bash for every `[TIMESTAMP]`. Do NOT use UTC or ISO 8601 format.

## Anti-Patterns — Prohibited Actions

These failure modes are from production runs. Violating ANY breaks the autopilot.

1. **DO NOT assume a teammate has no mailbox.** Every teammate gets a mailbox automatically — `SendMessage` works both ways from the moment it spawns. (The `team_name` Task parameter is accepted but ignored since v2.1.178; you don't need to set it.)
2. **DO NOT look for a team-creation step.** There isn't one — the team forms on your first `Task` spawn. Spawn the first teammate and the team exists.
3. **DO NOT doubt your tool access.** `SendMessage`, `shutdown_request`, and the task-list tools are always available to you and every teammate. (`TeamCreate`/`TeamDelete` no longer exist.) You CANNOT set a per-teammate permission `mode` at spawn — it is ignored; teammates inherit the lead's mode. For unattended autonomy the LEAD session must already run in an approving mode (`auto`, or `--dangerously-skip-permissions`), or teammate permission prompts bubble up to you mid-run.
4. **DO NOT implement or run workflows yourself.** Only teammates do that. Your job: spawn teammates, answer questions, log to trace, decide next step.
5. **DO NOT run slash commands or the Skill tool yourself.** Only teammates execute workflow commands.
6. **DO NOT spawn more than one teammate at a time.** Shut down the current teammate (receive ack or wait one turn) before spawning the next.
7. **DO NOT end the session after one teammate completes.** Continue the loop until ALL epics are done. The ONLY exit condition is: no more epics remain in sprint-status.yaml.
8. **DO NOT fix code or run tests yourself.** If a teammate's change breaks something, spawn a new dev-story teammate with the fix context instead. You are the orchestrator — delegate, never implement.
9. **DO NOT omit the FOREGROUND BASH RULE from spawn prompts.** Before every Task call, scan the prompt string for the literal phrase `FOREGROUND BASH RULE` — if missing, add it. Background bashes silently break the autopilot.
10. **DO NOT prepend to the trace file.** Always append at the end. Use a unique anchor from the last entry's tail — read `tail -30` of the file if unsure. A bare `---` is non-unique; include more preceding content. Prepending inverts chronology.
11. **DO NOT write `Status: COMPLETE` based on filesystem evidence alone.** COMPLETE only when the teammate's WORKFLOW COMPLETE message arrives in your mailbox. If you advance without it (e.g. confirmed hang), mark `Status: SYNTHESIZED — [reason]`.
12. **DO NOT start a second autopilot on the same repo at the same time.** A session has exactly one team, stored under a session-derived name (`~/.claude/teams/session-<first-8-of-session-id>/config.json`) that is auto-created at startup and auto-removed on exit — so there is no fixed shared file to poll and no manual cleanup to do. Guard on the shared *work* instead: before starting, confirm the trace file `{project-root}/BMAD-Autopilot/phase4-trace.md` doesn't already show an `In Progress` run whose last entry is recent (< 30 min old). If it does, ABORT and report to the user rather than double-driving the same sprint.

## Tool Inventory

These are REAL callable functions — not documentation, not placeholders. **TOOL CALLS** (Task, SendMessage, shutdown_request) are actions you perform. **FILE READS** (Read, Write, Edit) are data you consume. Do not confuse the two.

| Tool | When Called |
|------|-------------|
| **Task** | Once per workflow step — spawns a teammate (the team auto-forms on your first spawn) |
| **SendMessage** | Every teammate interaction (progress, status probe) |
| **shutdown_request** | End a teammate when its step is done (a `SendMessage` type) |
| **Read** | Read files (sprint status, trace, artifacts) |
| **Write** | Create trace file (initial creation only) |
| **Edit** | Append to trace file, update dashboard cells |
| **Bash** | Timestamps, git operations, process inspection |
