---
name: architecture-audit
description: Audit the file-browser codebase against its numbered architecture decisions (AD-1…AD-23 in ARCHITECTURE-SPINE.md) — layer boundaries, the `kind` discriminant, banned browser APIs, token-only styling, adapter parity. Use when asked to audit, sanity-check, or validate the CODEBASE against the spine. Not for reviewing a diff or a PR — that is the layer-reviewer agent's job.
argument-hint: "[AD number or area — omit to audit everything]"
allowed-tools: Read, Grep, Glob, Bash(npm run *), Bash(npm test)
---

<!--
  Level 5 "What is a Skill?" / "SKILL.md format" — three levels of progressive
  disclosure. Level 1 is this frontmatter (always in context, ~60 tokens).
  Level 2 is this body (loads only when the skill is invoked). Level 3 are the
  two files it points at, read only when a step needs them.

  Why a SKILL and not a rule: a procedure run occasionally, not a constraint
  worth paying for every turn. Why not an MCP server: it needs no new tool
  surface — Read/Grep/Bash already exist. `allowed-tools` pre-approves the
  gates for the turn that invokes the skill only (the grant clears on your next
  message); a `settings.json` `ask` rule would still outrank it.
-->

# Architecture audit

Audit scope: `$ARGUMENTS` (empty = the whole spine).

1. Read `references/ad-checklist.md` — one greppable check per architecture
   decision, with the exact pattern and the file set it applies to.
2. Run each applicable check. For every hit record `file:line`, the AD it
   violates, and the one-line fix. Then run `npm test` and
   `npm run lint:strict` and record PASS/FAIL for each.
3. Write the report in the shape of `examples/sample-report.md`: a table of
   checks with PASS/FAIL, findings under it, one summary line at the end.

Do not fix anything. Do not read `_bmad-output/**` beyond the spine itself.
