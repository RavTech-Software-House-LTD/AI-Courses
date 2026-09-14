# Architecture invariants (always-on)

<!--
  No `paths:` frontmatter → this rule is loaded in every session, like
  CLAUDE.md. It earns that cost: each rule below names a specific type or API,
  shows a Bad/Good pair, and prevents a mistake that actually happened here
  (Levels 1–3 "rule test": specific? has an example? prevents a real mistake?).
  Compare with `sources.md` / `styles.md`, which load only on a matching path.
-->

## 1. The core never imports upward

`src/lib/**` imports only other `src/lib/` modules and third-party packages —
never `react`, `src/state/`, or `src/components/`.

```ts
// Bad — src/lib/format.ts
import { useMemo } from 'react';
export function formatSize(bytes: number) { /* … */ }

// Good — src/lib/format.ts
export function formatSize(bytes: number): string | undefined { /* … */ }
// (memoize at the call site in a component, never in the core)
```

Why: `tsc -b` compiles the bad version without complaint, so only a rule and
the `post-edit-check` hook stand between the core and a React dependency.

## 2. `kind` is the only folder/file discriminant (AD-18)

```ts
// Bad
if (node.children) { … }          // an empty folder has children: []
if ('meta' in node) { … }
if (node.name.includes('.')) { … }

// Good
if (node.kind === 'folder') { … }
```

## 3. Absence is `undefined` (AD-7, AD-14)

```ts
// Bad
return bytes < 0 ? null : text;      // callers now test two shapes
return type ?? 'unknown';            // a fake value renders as a real row

// Good
return bytes < 0 ? undefined : text; // the caller skips the row
```

## 4. No network, storage, or writes (AD-12)

Forbidden anywhere in `src/`: `fetch`, `XMLHttpRequest`, `localStorage`,
`sessionStorage`, `indexedDB`, `createWritable`, `showSaveFilePicker`,
`removeEntry`, `move`. `showDirectoryPicker` is called with `{ mode: 'read' }`.

```ts
// Bad
localStorage.setItem('lastFolder', name);
// Good
// Reloading returns the app to its cold open — by design. Nothing to store.
```

## 5. Sibling order is total, and shared by both adapters (AD-22)

Both `fsaSource.ts` and `webkitSource.ts` sort with `compareTreeNodes` from
`entryOrder.ts`. Never add a comparator to an adapter.

```ts
// Bad — a locale compare alone leaves `README` / `readme` tied,
//       so each adapter emits whatever order enumeration happened to yield
return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });

// Good — tie-break on code units so the order is independent of enumeration
if (byLocale !== 0) return byLocale;
return a.name === b.name ? 0 : a.name < b.name ? -1 : 1;
```

Reason: codified 2026-09-09 from commit `b986a40` ("total sibling order") —
the two adapters produced different trees for the same folder during Story 1.3
review. The parity check (`npm test`) now asserts it.
