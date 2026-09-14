---
description: CODIFY step of the compounding loop — turn a lesson from this session into a dated, testable rule in .claude/rules/ (or CLAUDE.md §1 if it is a must-never).
argument-hint: "<the lesson, in one sentence>"
---

<!--
  Level 4 "CODIFY — the critical step" and Levels 1–3 "Rules compound".
  PLAN → DELEGATE → ASSESS → CODIFY: this command is the last arrow, made runnable.
  The output must pass the Levels 1–3 rule test: specific? has an example? prevents
  a real mistake you have seen?
-->

Lesson to codify: **$ARGUMENTS**

1. Decide where it belongs:
   - a must-never that applies to every turn → `CLAUDE.md` §1 (keep it to one line);
   - a convention for `src/lib/sources/**` → `.claude/rules/sources.md`;
   - a UI/styling convention → `.claude/rules/styles.md`;
   - any other always-true invariant → `.claude/rules/architecture.md`;
   - a *procedure* rather than a constraint → propose a skill instead and stop.
2. Write the rule in this exact shape (no generic phrasing like "use modern TypeScript"):

   ```
   ## N. <specific, checkable statement>
   // Bad  — <the concrete mistake, as code>
   // Good — <the concrete fix, as code>
   Reason: codified <today's date> from <commit / file:line / session> — <what went wrong once>.
   ```

3. Show the diff of the file you edited and, in one line, which of the three
   rule-test questions was hardest to satisfy. Do not edit anything else.
