# Prompting Claude 5 — What to Change

From two videos, both about Anthropic's Claude 5 prompting guides (Opus 5 / Fable 5 / Fable 5.1):
- Simon Scrapes, *Claude 5 Changed Prompting Forever* — youtu.be/dfi3BsEPxic
- Eric Tech, *Anthropic's 4 New Rules for Prompting Claude 5* — youtu.be/1pmKKYa5Xqc

The main idea: older prompts were written for models that did too little. Claude 5 models tend to do too much. So give them the goal and the reason, say what "done" looks like, and remove the step-by-step control.

## Stop doing

| Old habit | Why it hurts now | Do this instead |
| --- | --- | --- |
| Numbered step lists ("open X, compute Y, compare Z…") | Limits the model to your version of the job. Anthropic says old skills are often "too prescriptive" and can make output worse. | State the goal and the result you want. Let it plan the steps. |
| `CRITICAL: you MUST…` on a tool or skill rule | Written to stop older models under-triggering; current models over-trigger instead. (The docs scope this to Opus 4.5/4.6, not Claude 5.) | Write it plainly: "Use this tool when…" and add the reason. One `IMPORTANT` on a single line Claude keeps skipping is still endorsed — a pile of them isn't. |
| "Don't do X" rules | Tells it what to avoid, not what to do. | Describe the behavior you want and why. |
| "Walk me through your reasoning at each step" | On Fable 5 this can trigger a refusal, because it looks like an attempt to extract its hidden reasoning. | Remove it. If you need an explanation, ask for a short summary of the conclusion. |
| "Double-check every number" / "use a subagent to verify" | Opus 5 already checks its own work, so this pays for a second, repeated pass. | Remove it unless you really need an independent check. |
| Formatting and style rules in every prompt ("no bullets", "no jargon") | The model's system prompt already handles most of this, and your copies go stale. | Put one short voice rule in `CLAUDE.md` (e.g. "no mannered prose") and delete the rest. |

## Start doing

1. **Give the context and the reason before the task.** Say who it's for, what they'll use it for, and what matters to them. This lets the model make the small decisions you didn't spell out the way you would. The template, as published in the Fable 5 guide under "Give the reason, not only the request": *I'm working on [the larger task] for [who it's for]. They need [what the output enables]. With that in mind: [request].*
2. **Define "done" and the scope.** Give the length, what comes first, the format, and where it ends. Example: "Email under 300 words, starting with total leads, plus a table of the top 3 reasons." Without this, Claude 5 adds dashboards, backups and extra research you didn't ask for.
3. **Say whether you want an answer or an action.** Add something like this to `CLAUDE.md`:
   > If I'm describing a problem, asking a question, or thinking out loud, give me your assessment, report what you found, and stop. Before running anything that changes system state, check that the evidence supports it.

   (Scheduled or unattended jobs are the exception. Those should act on their own for reversible steps.)
4. **For big or unclear work, have Claude interview you.** This is a named section in the Claude Code best practices ("Let Claude interview you"). Ask it to interview you in detail with the AskUserQuestion tool — goal, technical approach, edge cases, trade-offs — to keep going until everything is covered, and then to write a complete spec to `SPEC.md`. Implement it in a fresh session.
5. **Match effort to the task.** Use low or medium for small jobs and high or above for hard ones. A stronger model at low effort can cost less than a weaker model at high effort. Try one task at two levels, and if the results match, keep the cheaper one.
6. **Use the colleague test.** Anthropic's Golden rule: show the prompt to a colleague with *minimal* context on the task. If they'd be confused, Claude will be too. (It says minimal context, not none — the widely quoted "no context" version is a paraphrase.)

## One-time cleanup (do this week)

- Run `/claude-api prompt-audit` on your skills and prompts. Also run `/skill-doctor` to check skills and `/doctor` for install problems, slow hooks, and duplicate `CLAUDE.md` content.
- Rewrite `CLAUDE.md` and your 3 most-used skills. Keep the goal, audience and definition of done. Turn every must/never into a plain instruction with a reason. Replace step lists with goals. Remove "think step by step", "show your reasoning" and "double-check" lines.
- Do this again after every model upgrade. Skills written for an older model keep a newer model at the older model's quality.

## Corrections to the videos (checked against Anthropic docs)

- **Default effort is `high`**, not medium. The levels are `low · medium · high · xhigh · max`, and `/effort auto` only resets the level; it isn't a level itself.
- **"Think carefully" is still fine as a light nudge.** The actual rule is narrower: don't ask Fable 5 to reproduce its reasoning in the response.
- The Fable 5.1 term is **"mannered prose"**, not "managed prose".
- `/claude-api prompt-audit` does take a scope (a folder or the current directory) and a target model, and returns proposed fixes for you to approve. "State the boundaries" comes from the Fable 5 guide, not the Opus 5 one.
- Thinking is on by default for Opus 5, but Claude Code has its own thinking toggle.
- The "grill-me" interview skill in video 2 is third-party. The built-in way is simply asking Claude to interview you with AskUserQuestion.
