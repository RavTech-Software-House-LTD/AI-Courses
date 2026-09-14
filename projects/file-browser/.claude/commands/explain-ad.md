---
description: Explain one numbered architecture decision (AD-1…AD-23) from the spine, with where it shows up in the code.
argument-hint: "<AD number>"
arguments: [ad]
allowed-tools: Read, Grep
---

<!--
  Level 5 "Custom slash commands" / "Commands with arguments": `arguments: [ad]`
  names the first argument, so `$ad` == `$0` == `$ARGUMENTS[0]`; `$ARGUMENTS` is
  the whole string. A `.claude/commands/` file takes the same frontmatter as a
  SKILL.md except `name` and `paths` (skills are the preferred home; this form
  still works).
-->

Read `_bmad-output/planning-artifacts/architecture/architecture-file-browser-2026-09-02/ARCHITECTURE-SPINE.md`
and find the section for **AD-$ad**. Then `grep -rn "AD-$ad\b" src checks`.

Answer in four short parts: (1) the decision in one sentence, (2) why it was made,
(3) the files that cite it, (4) the one mistake it prevents. No code blocks longer
than five lines.
