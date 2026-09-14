---
name: add-detail-handler
description: Scaffold a new deep-detail handler (e.g. PDF page count, text line count) following this repo's registry pattern — a `DeepDetailHandler` that takes a File, never throws, returns the three-member DeepDetail union, and is dispatched from resolveHandler. Use when adding a file type to the detail pane.
---

<!--
  Levels 1–3 "Skills" — the A/B twin of generate-fixture. This skill's
  description IS loaded into context every session (see it under Skills in
  /context); its body loads only when invoked. Compare: generate-fixture sets
  `disable-model-invocation: true`, so its description is absent from /context.
-->

# Add a deep-detail handler

1. Read `src/lib/detail/registry.ts` and `src/lib/detail/imageDetail.ts` — the
   only existing handler — and `src/lib/types.ts` (`DeepDetail`,
   `DeepDetailHandler`).
2. Create `src/lib/detail/<kind>Detail.ts` exporting
   `export const <kind>Detail: DeepDetailHandler = async (file) => { … }`.
   It must resolve to `{ status: 'ok', … }` or `{ status: 'unreadable' }` and
   **never reject** (AD-7). Wrap the parse in try/catch. No React, no store.
3. If the new type needs classification, widen `src/lib/fileKind.ts` (the one
   classifier — AD-23) rather than checking MIME or extension in the registry.
4. Add exactly one branch to `resolveHandler` in `registry.ts`. The registry
   stays a pure lookup: no I/O, no `FolderSource`, no `getFile` (AD-8, AD-16).
5. Render the new fields in `src/components/DetailPane.tsx` through an existing
   `MetadataRow`; add a token to `tokens.css` only if the designer agrees.
6. Add a check to `checks/adapter-parity.ts` only if the change touches the
   walk; otherwise run `npm run check` and stop.

Mirror `imageDetail.ts` as the template; do not invent a second pattern.
