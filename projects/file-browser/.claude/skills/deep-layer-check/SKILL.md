---
name: deep-layer-check
description: Run the layer-reviewer agent over the whole of src/lib in a forked context and return only its findings. Use when a change under src/lib is large enough that reading every file would flood the main window.
context: fork
agent: layer-reviewer
paths: ["src/lib/**"]
user-invocable: true
---

<!--
  Level 7 "Full frontmatter reference" / "Agent vs Skill": the skill-only keys.
  `context: fork` runs the body in a separate subagent instead of inline;
  `agent:` names which agent definition that subagent uses (so the read-only
  tool list of layer-reviewer applies); `paths:` auto-suggests this skill when
  a file under src/lib is being worked on. An agent is WHO does the work; this
  skill is HOW one piece of work is done.
-->

Review every `.ts` file under `src/lib/` against the five layer-reviewer rules.
Return the findings list only — no preamble — or the single word `CLEAN`.
