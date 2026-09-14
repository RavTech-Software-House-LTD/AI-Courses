---
description: Scaffold a presentational React component that follows this repo's rules (tokens only, no state, ARIA where relevant).
argument-hint: "<ComponentName> <folder: components|components/detail>"
allowed-tools: Bash(ls *)
---

<!--
  Level 5 "Commands with arguments" — everything at once:
    $0 / $1          positional args, 0-BASED (shorthand for $ARGUMENTS[0] / $ARGUMENTS[1]);
                     `arguments: [name, folder]` would name them $name / $folder (see explain-ad.md)
    !`cmd`           bash pre-processing: runs BEFORE Claude sees the prompt, output is inlined
    @path            pulls a file into the prompt
    allowed-tools    pre-approves `ls` for the pre-processing line

  Governance gotcha worth saying out loud: the !` ` expansion runs before any
  assistant turn and has no channel to ask a human, so a command whose bash is
  gated by an `ask` rule in settings.json fails closed there. Keep pre-processing
  to read-only commands you have allow-listed (like `ls`).
-->

Existing components (so you match their style and do not duplicate one):

!`ls src/components src/components/detail`

Design tokens available (use `var(--token)` from here and nowhere else):

@src/styles/tokens.css

Create `src/$1/$0.tsx`:

- a default-exported function component named `$0` with a typed `Props` type;
- **presentational only** (AD-6): no `useState` for shared state, no effects that
  dispatch, no port access — it renders props and reports intent through callbacks;
- styles in `src/styles/$0.css` (kebab-case class names), every value via
  `var(--token)`, light mode only, no box-shadow;
- if it renders a list or tree, carry the WAI-ARIA roles the tree already uses (AD-10);
- a 3–5 line header comment citing the ADs it obeys, like `TreeRow.tsx` does.

Then run `npm run typecheck` and `npx oxlint --deny-warnings` and show the diff.
