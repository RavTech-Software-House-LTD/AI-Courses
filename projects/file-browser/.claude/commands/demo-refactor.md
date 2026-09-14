---
description: Run the Levels 1–3 "engineered prompt" refactor — make findNodeByPath tolerate an undefined root and update its callers, with the six prompt layers labelled.
---

<!--
  Levels 1–3 "Anatomy of a prompt" / "Vague vs. engineered" / Level 5 "Custom slash commands".
  The vague version is:  "fix the lookup in my code".
  This file is the engineered version, saved so the demo never improvises.
  A command = a repeatable trigger with no procedure to teach (cf. a skill).
-->

<role>You are a TypeScript engineer working in file-browser's framework-free core (`src/lib/`).</role>

<context>
`src/lib/detail/findNode.ts` exports `findNodeByPath(root: TreeNode, path: string)` and
`findFileByPath(root: TreeNode | undefined, path: string | undefined)`. Only the second
tolerates an `undefined` root; `App.tsx` therefore calls `findFileByPath` twice (once in
the resolution effect, once for `selectedNode`) and `DetailPane` receives the node.
`kind` is the only folder/file test (AD-18); absence is `undefined`, never `null`.
</context>

<task>
Make `findNodeByPath` accept `root: TreeNode | undefined` and return `undefined` for it, so
`findFileByPath` becomes a thin `kind === 'file'` filter over it. Update every caller
(`grep -rn "findNodeByPath\|findFileByPath" src checks`) and keep both signatures'
return type `TreeNode | undefined`.
</task>

<constraints>
- No React import into `src/lib/` (the post-edit hook will reject it).
- Do not touch `src/state/appReducer.ts`; the reducer never walks the tree (AD-6).
- Add one assertion to `checks/adapter-parity.ts` for the `undefined` root.
- Run `npm run check` before reporting.
</constraints>

<format>Show the diff only, then one line: what `npm run check` printed.</format>

<examples>
Good absence handling from this repo: `formatSize` returns `undefined` for a negative
size and the caller skips the row — mirror that, do not throw and do not return `null`.
</examples>
