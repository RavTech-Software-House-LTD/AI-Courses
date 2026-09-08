---
title: 'Story 1.2: Shared types, file classification, and the single application store'
type: 'feature'
created: '2026-09-06'
baseline_revision: 'fc4ec600ce520d684fa2519646bc8e36cafa13a2'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-file-browser-2026-09-02/ARCHITECTURE-SPINE.md'
warnings: [oversized]
deferred:
  - summary: >-
      No focus-outline primitive exists, and AD-11's literal-ban carve-out leaves
      the design contract's 2px outline width and offset nowhere legal to live.
    evidence: |-
      Carried forward unresolved from Story 1.1. DESIGN.md defines the recipe only
      under components.focus-outline (color {colors.focus-ring}, width 2px, offset
      2px), and AD-11 forbids transcribing components.* as tokens. Story 1.2 adds
      no focusable element and no styling, so nothing is broken today, but
      --colors-focus-ring is still unconsumed and Stories 1.5-1.7 each need the
      primitive to meet the epic's "focus indicator that is never suppressed"
      floor. Whoever builds the picker button first must decide whether the
      2px/offset literals are permitted in app.css or whether a
      --components-focus-outline-* pair is the exception AD-11 tolerates.
    location: >-
      src/styles/app.css
    severity: medium
  - summary: >-
      DESIGN.md contradicts itself on the disclosure triangle's expanded color.
    evidence: |-
      Carried forward unresolved from Story 1.1. The Colors prose reserves
      Selection Blue for "focus rings and the disclosure triangle's expanded
      state", while components.disclosure-triangle declares color
      {colors.text-secondary} with rotate-expanded 90deg and no expanded color.
      epic-1-context.md follows the token block ("rotates on expand without
      changing color") without recording the conflict. Pre-existing in a planning
      artifact; Story 1.6 will hit it and needs a recorded decision.
    location: >-
      _bmad-output/planning-artifacts/ux-designs/ux-file-browser-2026-08-20/DESIGN.md
    severity: low
  - summary: >-
      sprint-status.yaml is the orchestrator's artifact and is not updated by this story.
    evidence: |-
      Carried forward from Story 1.1. build-auto is barred from writing the
      caller's orchestration fields, so sprint-status.yaml's entry for this story
      is the caller's to advance.
    location: >-
      _bmad-output/implementation-artifacts/sprint-status.yaml
    severity: low
  - summary: >-
      A cancelled picker cannot restore a prior `'denied'` status, so the denial
      message disappears when the user reopens and dismisses the picker.
    evidence: |-
      AD-20 requires a cancelled picker to return "to the prior status and
      changes nothing else". `PICK_STARTED` overwrites `pickerStatus` with
      `'picking'`, and `PICKER_FAILED { reason: 'cancelled' }` derives the
      restored status as `state.rootNode === undefined ? 'idle' : 'ready'` --
      which can never yield `'denied'`. Sequence: root denied (`'denied'`,
      `rootNode: undefined`) -> `PICK_STARTED` -> user dismisses the OS dialog ->
      status lands on `'idle'` and the "Couldn't access that folder -- try
      again." message vanishes. Recovering it needs the prior status stored,
      which AD-6's closed nine-field `AppState` forbids: AD-6 and AD-20 conflict
      here, pre-existing in the spine, and the resolution is an architecture
      decision. Story 1.5 renders that message and its builder needs the call.
    location: >-
      src/state/appReducer.ts:123
    severity: medium
  - summary: >-
      The story's only behavioral evidence is a scratchpad script that is not
      committed, so nothing re-runs it as Stories 1.3-1.7 edit the store's consumers.
    evidence: |-
      The reducer's token-staleness, path-stamp, referential-identity and
      collapse-focus rules and the whole classifier are asserted only by
      `check-1-2.mts`, which lives at a machine-local scratchpad path, imports by
      absolute path, and is excluded from the commit. Every committed check is a
      `grep` over source text or `tsc -b`/`oxlint`, none of which observes a
      reducer branch. The script needs no dependency (`node
      --experimental-strip-types`, and `erasableSyntaxOnly` is already on), so
      committing it with relative imports plus an npm script would cost only the
      file. Reversing this is a project-level call: the spine defers "a test
      suite and its framework", the epic makes the live demo the acceptance
      evidence, and Story 1.1 recorded the same decision -- so it is not this
      story's to overturn alone.
    location: >-
      package.json
    severity: medium
  - summary: >-
      `DEEP_DETAIL_RESOLVED` is guarded by `path` alone, so a result from a
      previous folder can still land on a same-named file in a new one.
    evidence: |-
      AD-13 specifies the path-only guard and the reducer implements it exactly.
      But `FOLDER_PICKED` resets `selectedPath` to `undefined`, and if the user
      then selects a file at the same path in the new folder before the old
      parse settles, the stale dispatch matches and renders the previous
      folder's EXIF beside the new file -- the exact outcome AD-13 exists to
      prevent. Adding `token` to the action would add payload surface no AD
      sanctions; the cheaper fix belongs to Story 2.2, which owns the resolution
      effect in `App.tsx` and can cancel the in-flight parse on cleanup. Narrow
      (needs a re-pick mid-parse plus reselecting the identical path), so it is
      recorded rather than guarded here.
    location: >-
      src/state/appReducer.ts:180
    severity: medium
---

<intent-contract>

## Intent

**Problem:** Stories 1.3-1.7 and all of Epic 2 read from a shared `TreeNode`/`FileMeta` shape, a single image classifier, and one reducer store — none of which exist. Built in parallel without them, each story would invent its own incompatible copy, which is the exact rot AD-6, AD-18 and AD-23 exist to prevent.

**Approach:** Author the three contract files once, in the fixed locations the architecture's source tree names — `src/lib/types.ts`, `src/lib/fileKind.ts`, `src/state/appReducer.ts` — transcribing AD-18's, AD-7's, AD-16's, AD-14's, AD-6's, AD-19's, AD-20's and AD-23's declarations literally rather than paraphrasing them. No UI, no styling, no component change.

## Boundaries & Constraints

**Always:**
- `kind` is the only permitted folder/file test (AD-18). `FileMeta`'s three fields are all **required**, with `type: string | undefined` — not `type?: string` (AD-14).
- An absent value is `undefined` — never `null`, `""`, or `"unknown"` (conventions).
- `src/lib/` imports nothing from React, `src/state/`, or `src/components/` (`src/lib/README.md`). `src/state/` imports only from `src/lib/`.
- Every reducer case returns `state` itself (referential identity) when the spec says "unchanged", so React skips the re-render.
- `AppState` has exactly the nine fields AD-6 names; `PickerStatus` has exactly AD-20's four members; `AppAction` has exactly AD-6's seven action names.
- The reducer is pure and synchronous: no I/O, no `Date.now()`, no random, no tree walk.

**Never:**
- No test framework, runner, or dependency is added — the spine defers a test suite, and Story 1.1 already recorded that decision.
- No `'cancelled'` member on `PickerStatus` (AD-20); no action that names a direction, e.g. `FOCUS_MOVED` (AD-6).
- No image formats beyond `image/jpeg` / `image/png` and `.jpg` / `.jpeg` / `.png`; `.heic`, `.tiff`, `.gif`, `.webp`, `.svg` are files in v1 (AD-23).
- No `useState`, no React import, no component or CSS edit, no adapter implementation, no deep-detail handler, no `format.ts`.
- No new export from `src/lib/types.ts` beyond the four AD-mandated types.

## I/O & Edge-Case Matrix

The reducer is this story's only behavior surface. Each row is one dispatch against a prior state.

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Pick starts | any state, `pickToken: n` | `pickToken: n+1`, `pickerStatus: 'picking'`; `rootNode`, `expandedPaths`, `selectedPath`, `focusedPath`, `deepDetail` untouched | No error expected |
| Pick lands, matching token | `pickToken: 1`; `FOLDER_PICKED { token: 1, rootNode, folderSource, usingFallback }` | `rootNode` and `folderSource` replaced, `pickerStatus: 'ready'`, `expandedPaths` empty, `selectedPath`/`deepDetail` `undefined`, `focusedPath` = first child's path, `usingFallback` sticky-OR'd | No error expected |
| Pick lands into an empty folder | new `rootNode` with `children: []` | as above but `focusedPath: undefined` — no tree is rendered (AD-19) | No error expected |
| Stale pick lands | `pickToken: 2`; `FOLDER_PICKED { token: 1, … }` or `PICKER_FAILED { token: 1 }` | same `state` object returned, unchanged | Ignored entirely (AD-20) |
| Pick denied | `PICKER_FAILED { token, reason: 'denied' }`, matching token | `pickerStatus: 'denied'`; tree, selection, expansion, focus untouched | Denial is state, not a throw |
| Pick cancelled | `PICKER_FAILED { token, reason: 'cancelled' }`, matching token | `pickerStatus` returns to `'ready'` if `rootNode` exists, else `'idle'`; nothing else changes | Not an error (AD-20) |
| Folder toggled open/closed | `NODE_TOGGLED { path }` | `path` added to / removed from a **new** `expandedPaths` Set | No error expected |
| Collapse hides focus | `NODE_TOGGLED { path: 'a' }` collapsing while `focusedPath: 'a/b/c.txt'` | `focusedPath` becomes `'a'` (AD-19) | No error expected |
| New file selected | `FILE_SELECTED { path }`, `path !== state.selectedPath` | `selectedPath` set **and** `deepDetail` cleared in one reduction (AD-13) | No error expected |
| Same file re-selected | `FILE_SELECTED { path }`, `path === state.selectedPath` | same `state` object returned — no toggle-off, no deselect | No error expected |
| Deep detail lands for current selection | `DEEP_DETAIL_RESOLVED { path, detail }`, `path === state.selectedPath` | `deepDetail = { path, detail }` | No error expected |
| Deep detail lands for a stale selection | `path !== state.selectedPath` (including `selectedPath: undefined`) | same `state` object returned, result discarded (AD-13) | Discarded silently |
| Focus set | `FOCUS_SET { path }` | `focusedPath` set; no other field changes, no tree walk | No error expected |
| Image by MIME | file node, `meta.type: 'image/png'` | `fileKind` → `'image'` | No error expected |
| Image by extension | file node, `meta.type: undefined`, name `PHOTO.JPG` | `fileKind` → `'image'` (case-insensitive) | No error expected |
| MIME mismatch beats extension | file node, `meta.type: 'application/octet-stream'`, name `a.png` | `fileKind` → `'file'` — the extension fallback fires only when `meta.type` is `undefined` | No error expected |
| Excluded v1 format | `meta.type: 'image/gif'`, or `undefined` with name `a.webp` | `fileKind` → `'file'` | No error expected |
| Folder node | `kind: 'folder'` (empty, or `unreadable: true`) | `fileKind` → `'folder'` | No error expected |

</intent-contract>

## Code Map

Verified at plan time. `src/lib/types.ts`, `src/lib/fileKind.ts`, `src/lib/sources/FolderSource.ts` and `src/state/appReducer.ts` do **not** exist; `src/lib/sources/`, `src/lib/detail/` and `src/state/` hold only `.gitkeep`.

- `src/lib/README.md` -- the in-tree dependency-direction rule (`src/lib/` never imports React, `src/state/`, or `src/components/`). Read it; it is the layering constraint this story must not break.
- `src/App.tsx`, `src/components/EmptyState.tsx` -- Story 1.1's shell. **Do not modify.** The store is not wired into `App.tsx` until Story 1.5; this story ships the reducer unconsumed.
- `src/styles/tokens.css`, `src/styles/app.css` -- untouched by this story.
- `tsconfig.app.json` -- `strict: true`, `include: ["src"]`, `noUnusedLocals`/`noUnusedParameters` on (template defaults). An unused local in a new file fails `npm run build`.
- `package.json` -- `build` is `tsc -b && vite build`; `lint` is `oxlint`. No test script, and none is added.

Authoritative declarations to transcribe **verbatim**, not paraphrase (`ARCHITECTURE-SPINE.md`):
- **AD-18** (line ~179) -- the `TreeNode` union, written out as code in the AD. Copy it.
- **AD-14** (line ~155) -- `FileMeta = { size: number; type: string | undefined; lastModified: number }`, required.
- **AD-7** (line ~106) -- the three-member `DeepDetail` union, written out as code. **AD-21** (line ~203) makes `dimensions` optional on `'ok'`.
- **AD-16** (line ~167) -- `type DeepDetailHandler = (file: File) => Promise<DeepDetail>`.
- **AD-3** (line ~80) -- `getFile(node: TreeNode): Promise<File | undefined>`, the only member of the port this story declares.
- **AD-6** (line ~98) -- the nine `AppState` fields and the seven action names. **AD-20** (line ~197) -- `PickerStatus`, the token rule, cancel semantics. **AD-19** (line ~191) -- `focusedPath` reset and the collapse-repair rule. **AD-13** (line ~149) -- `deepDetail` path-stamping. **AD-23** (line ~215) -- the classifier and the v1 image list.
- **Consistency Conventions** (line ~221) -- naming (`camelCase.ts` core modules, `SCREAMING_SNAKE` actions, no `I`-prefix) and the absence convention.

## Tasks & Acceptance

**Execution:**

- `src/lib/types.ts` -- declare `FileMeta`, `TreeNode`, `DeepDetail`, `DeepDetailHandler` and nothing else, transcribed from AD-14/AD-18/AD-7/AD-21/AD-16 -- these are the shapes every later story shares; a paraphrase is a second source of truth.
- `src/lib/sources/FolderSource.ts` -- declare `export interface FolderSource { getFile(node: TreeNode): Promise<File | undefined>; }` plus a comment stating Story 1.3 adds the root-tree accessor -- `AppState.folderSource` cannot be typed without it and `tsc -b` would fail; see Design Notes for why only `getFile` is declared here.
- `src/lib/fileKind.ts` -- export `type FileKind = 'folder' | 'image' | 'file'` and `fileKind(node: TreeNode): FileKind` per AD-23, with the MIME set and extension list as named module constants -- one classifier, and widening it stays a one-line change.
- `src/state/appReducer.ts` -- declare `PickerStatus`, `AppState`, `AppAction`, `initialAppState`, and `appReducer(state, action): AppState` covering every I/O Matrix row -- AD-6's single store; the file is authored complete here so no later story widens the closed unions.
- **Verify** -- run `npm run build` and `npm run lint`, then the reducer/classifier assertion script described under Verification -- the reducer's token, path-stamp and no-op rules have no live-demo surface, so an executable check is the only honest evidence.
- **Commit** -- one commit on `master` once build, lint and the assertion script all pass. The script lives in the scratchpad and is **not** committed.

**Acceptance Criteria:**

- Given the pinned toolchain, when `npm run build` and `npm run lint` run, then both exit 0 with zero TypeScript errors.
- Given the layering rule, when `grep -rnE "from '(react|\.\./state|\.\./components)" src/lib/` runs, then it returns nothing, and `src/state/appReducer.ts` imports only from `src/lib/`.
- Given AD-14's required fields, when a `TreeNode` file literal omits `meta.type`, then `tsc` reports an error — `type` is required with an explicit `undefined` in its type, not an optional property.
- Given AD-6's closed state, when `AppState` is read, then it declares exactly `folderSource`, `rootNode`, `expandedPaths`, `selectedPath`, `focusedPath`, `deepDetail`, `pickerStatus`, `pickToken`, `usingFallback` — no tenth field.
- Given AD-20, when `grep -n "cancelled" src/state/appReducer.ts` runs, then `'cancelled'` appears only as a `PICKER_FAILED` reason and never as a `PickerStatus` member.
- Given AD-6's no-direction rule, when `grep -rniE "MOVED|_UP|_DOWN|_LEFT|_RIGHT|EXPAND_|COLLAPSE_" src/state/` runs, then it returns nothing.
- Given the operational envelope, when `grep -rnE "fetch\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|[iI]ndexedDB|import\.meta\.env" src/` runs, then it returns nothing.
- Given AD-2's adapter containment, when `grep -rn "showDirectoryPicker\|FileSystemDirectoryHandle\|FileSystemFileHandle\|webkitRelativePath" src/` runs outside `src/lib/sources/`, then it returns nothing — and this story's `FolderSource.ts` references none of them either.
- Given Story 1.1's shipped shell, when `git diff --stat` for this commit is read, then `src/App.tsx`, `src/components/`, `src/styles/`, `index.html` and `package.json` are unchanged.

## Spec Change Log

## Review Triage Log

### 2026-09-06 — Review pass

- verdicts: 26 findings — high 0, medium 6, low 15, false 5, maybe-false 0
- findings:
  - `[medium]` `[defer]` blind-hunter: `PICKER_FAILED { reason: 'cancelled' }` derives away a prior `'denied'` status — verified: `PICK_STARTED` overwrites the status with `'picking'`, so no guard on `state.pickerStatus` can recover `'denied'`; restoring it needs a tenth `AppState` field, which AD-6 forbids. AD-6 and AD-20 conflict in the spine; deferred as an architecture decision for Story 1.5.
  - `[low]` `[patch]` blind-hunter: the `FOCUS_SET` comment misquotes AD-6 to justify skipping validation, and no action's path is validated against the tree — verified the misquote (AD-6 sanctions validation, forbids computation) and corrected the comment. The missing validation itself is unreachable today (only rendered rows dispatch) and adding a tree walk is more than a direct correction.
  - `[low]` `[patch]` blind-hunter: `FOCUS_SET` and the cancel branch of `PICKER_FAILED` return fresh objects when nothing changes, breaking the file's own referential-identity contract — verified both; added early `return state` guards to each.
  - `[false]` blind-hunter: `appReducer` has no exhaustiveness guard, so widening `AppAction` degrades silently — refuted by probe: adding an eighth member with no case fails `tsc` with TS2366 ("Function lacks ending return statement and return type does not include 'undefined'"). No untyped caller exists to reach the runtime case.
  - `[low]` `[reject]` blind-hunter: `fileKind` has no defense for `meta.type === ''` — real but unreachable (no adapter exists yet), and the `'' → undefined` normalization is an explicit acceptance criterion of Stories 1.3 and 1.4; a second `''` test here would duplicate the boundary rule AD-14 places at the adapter.
  - `[false]` blind-hunter: `usingFallback`'s sticky OR has no ratification — refuted: Story 1.4's acceptance criteria state verbatim that the flag "stays `true` for the rest of the session, including across later picks", which the Design Note cites.
  - `[low]` `[reject]` blind-hunter: the acceptance criteria assert only build, lint and grep results, never behavior — real, but the behavioral surface is covered by the I/O matrix and its assertion run, and the fix is to edit this build's spec.
  - `[medium]` `[defer]` blind-hunter: the only executable evidence is a script deleted by design — verified; deferred as a project-level decision, since the spine, the epic and Story 1.1 all record the no-test-suite choice.
  - `[low]` `[reject]` blind-hunter: `engines.node` allows `^20.19.0`, where `--experimental-strip-types` does not exist — factually correct (`package.json:7`), but the fix is to edit this build's spec's Verification section, and the script is scratchpad-only.
  - `[low]` `[reject]` blind-hunter: the acceptance list and the verification command list do not cover each other, and the AD-2 grep lacks its stated path exclusion — verified; both are this build's spec text, and the AD-2 grep returns nothing today and is never re-run by a later story.
  - `[low]` `[reject]` edge-case: `meta.type === ''` skips the extension fallback — same finding and same refutation as the blind-hunter row above.
  - `[medium]` `[defer]` edge-case: cancel after a denial loses the denial — same root cause as the first row; the proposed `state.pickerStatus === 'denied'` guard cannot fire, since `PICK_STARTED` already replaced the status.
  - `[medium]` `[defer]` edge-case: `DEEP_DETAIL_RESOLVED` is stamped by path only, with no `pickToken` — verified reachable in principle (re-pick mid-parse, then reselect the identical path). AD-13 specifies the path-only guard, and adding a token widens action surface no AD sanctions; deferred to Story 2.2, which owns the resolution effect and can cancel on cleanup.
  - `[low]` `[patch]` edge-case: `FOCUS_SET` lacks a same-path no-op — same root cause as the identity-contract patch; fixed.
  - `[low]` `[reject]` edge-case: `FOCUS_SET`/`FILE_SELECTED` accept a path absent from the tree — real as an unguarded contract, but no dispatcher can produce such a path (only rendered rows dispatch), and the fix adds a tree walk, i.e. more than a direct correction.
  - `[false]` edge-case: a missing `default` returns `undefined` as the next state — same refutation as the blind-hunter exhaustiveness row; the switch is provably exhaustive and no untyped action can arrive.
  - `[low]` `[patch]` edge-case: the AD-6 transcription contradicts itself around `firstVisiblePath` — the comment wording was the defect and was corrected; the computation itself reads `action.rootNode`, not `state.rootNode`, and is required by AD-19.
  - `[medium]` `[defer]` verification-gap: no test framework or committed check exists; `check-1-2.mts` runs green but nothing re-runs it — same root cause as the blind-hunter row; deferred.
  - `[low]` `[patch]` verification-gap: `FOCUS_SET` violates the invariant its own file header states — same root cause as the identity-contract patch; fixed.
  - `[medium]` `[defer]` verification-gap: `PICKER_FAILED { reason: 'cancelled' }` cannot restore `'denied'` — same root cause as the first row; deferred.
  - `[low]` `[reject]` intent-alignment: the intent's behavioral expectations live at the reducer, while the committed acceptance list is entirely static — same substance as the blind-hunter acceptance-criteria row; the fix is to edit this build's spec.
  - `[low]` `[reject]` intent-alignment: the check script asserts the spec's derived matrix rather than the story's acceptance criteria — the matrix is derived from those criteria plus the ADs they cite, and no divergent outcome was named.
  - `[false]` intent-alignment: `FolderSource.ts` reaches into Story 1.3's first acceptance surface — verified no bad outcome: only AD-3's verbatim `getFile` is declared, the root-tree accessor is explicitly left to 1.3, and 1.3's criterion describes the file's final content, so it stays satisfiable.
  - `[false]` intent-alignment: `firstVisiblePath` is correct only under AD-22's "root is not rendered as a tree row" — AD-22 states exactly that, so the premise holds and no bad outcome occurs.
  - `[low]` `[reject]` intent-alignment: `PICKER_FAILED` gains a `reason` payload no acceptance criterion names — verified as a deliberate, documented reading of AD-20's elliptical payloads; no harm named, and its one real consequence is already deferred in the first row.
  - `[low]` `[reject]` intent-alignment: the spec file shows as modified in the working tree after the commit — expected; finalization commits it.

## Design Notes

**Why `FolderSource.ts` is created here, with one member.** Story 1.3 owns that file's ACs, but `AppState.folderSource` is mandated by AD-6 and cannot be typed against a file that does not exist — `tsc -b` fails outright. So this story declares only the member AD-3 specifies verbatim (`getFile`) and leaves 1.3's "root-tree accessor" — whose name and shape AD-3 does not fix — to 1.3, which extends the same interface rather than inventing a second one. 1.3's AC ("it declares an interface with `getFile` … and a root-tree accessor") describes the file's final content and stays satisfiable.

**`PICKER_FAILED` carries a `reason`.** AD-20 requires two behaviors from one action: a denial sets `pickerStatus: 'denied'`, and a cancel "returns to the prior status and changes nothing else" — while `AppAction` is closed to seven names, so Story 1.5 cannot add a cancel action. AD-20 writes payloads elliptically (`FOLDER_PICKED { token, … }`), so `{ token }` reads as "must carry the token", not "carries only the token". Hence `PICKER_FAILED { token; reason: 'denied' | 'cancelled' }`. Prior status is derived, not stored — `AppState` stays at nine fields:

```ts
case 'PICKER_FAILED':
  if (action.token !== state.pickToken) return state;
  return action.reason === 'denied'
    ? { ...state, pickerStatus: 'denied' }
    : { ...state, pickerStatus: state.rootNode === undefined ? 'idle' : 'ready' };
```

**`focusedPath` on `FOLDER_PICKED` needs no flatten.** AD-6 says the reducer never computes a path from `rootNode`; AD-19 says `FOLDER_PICKED` sets `focusedPath` to the new tree's first visible row. AD-19 is the specific rule and wins, and because `expandedPaths` resets empty in the same reduction, the first visible row is exactly `rootNode.children[0]` — a direct read, not a traversal. Guard it with `kind === 'folder'` (AD-18: `kind` is the only permitted test), and yield `undefined` when `children` is empty.

**`usingFallback` is sticky.** Story 1.4 requires it to stay `true` across later picks, so `FOLDER_PICKED` OR-s it: `usingFallback: state.usingFallback || action.usingFallback`.

**Collapse repairs focus in the reducer, not the component.** AD-19 binds `state/appReducer.ts` and requires that a collapse hiding the focused row moves focus to the collapsing ancestor. It is a pure string test — `focusedPath.startsWith(action.path + '/')` — with no tree walk, so it belongs here rather than in Story 1.6's component, where AD-6 would flag it as component-held state logic. Story 1.2's ACs are silent on it; the AD is not.

**Settled implementation choices** (recorded so later stories do not re-litigate): `expandedPaths` is `Set<string>`, replaced with a new `Set` on every toggle so React sees a changed reference; `deepDetail`, `rootNode`, `selectedPath`, `focusedPath` and `folderSource` are `T | undefined` rather than optional properties, matching `FileMeta.type`'s required-but-nullable convention; `FOCUS_SET` does not validate the path against the tree (that would need the traversal AD-6 forbids); the extension fallback lowercases the name before matching.

## Verification

**Commands:**
- `npm run build` -- expected: exits 0, zero TypeScript errors, `dist/` produced.
- `npx oxlint --deny-warnings` -- expected: exits 0 with no warnings. Use this, **not** `npm run lint`:
  the packaged script exits 0 even when oxlint prints warnings, so its exit code is not a gate.
- `node --experimental-strip-types <scratchpad>/check-1-2.mts` -- expected: prints `ok` and exits 0. The script imports `src/state/appReducer.ts` and `src/lib/fileKind.ts` directly and asserts **every** I/O Matrix row with `node:assert/strict`, including that "unchanged" cases return the identical object (`assert.equal(next, prev)`). Both modules are runtime-import-free (they use `import type` only), so Node's type stripping loads them with no bundler and no new dependency. The script is scratchpad-only and is not committed.
- `grep -rnE "from '(react|\.\./state|\.\./components)" src/lib/` -- expected: no output.
- `grep -rniE "MOVED|_UP|_DOWN|_LEFT|_RIGHT|EXPAND_|COLLAPSE_" src/state/` -- expected: no output.
- `grep -rnE "fetch\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|[iI]ndexedDB|import\.meta\.env" src/` -- expected: no output.
- `git status --porcelain` after committing -- expected: no output; `git show --stat HEAD` lists only the four new source files and the spec.

## Auto Run Result

Status: done

**Implemented change.** The three shared contracts every later story reads from now exist, authored once in the locations the architecture's source tree fixes. `src/lib/types.ts` declares `FileMeta`, `TreeNode`, `DeepDetail` and `DeepDetailHandler`, transcribed from AD-14/AD-18/AD-7/AD-21/AD-16 rather than paraphrased. `src/lib/fileKind.ts` is the single classifier of AD-23, with the v1 image set as named module constants and the extension fallback firing only when `meta.type` is `undefined`. `src/state/appReducer.ts` is AD-6's single store: nine state fields, four `PickerStatus` members, seven closed past-tense actions, plus AD-20's monotonic token guard, AD-19's focus reset and collapse repair, AD-13's path-stamped deep detail, and the sticky `usingFallback`. A fourth file, `src/lib/sources/FolderSource.ts`, declares only AD-3's verbatim `getFile` — `AppState.folderSource` cannot be typed without it — and leaves Story 1.3's root-tree accessor to Story 1.3. No component, stylesheet, config or dependency changed.

**Files changed**

- `src/lib/types.ts` — the four shared type declarations, with the AD each is transcribed from recorded inline.
- `src/lib/fileKind.ts` — `FileKind` and `fileKind(node)`; MIME set and extension list as named constants so widening the set stays a one-line change.
- `src/lib/sources/FolderSource.ts` — the port's `getFile` member only, with a note that Story 1.3 extends this same interface.
- `src/state/appReducer.ts` — `PickerStatus`, `AppState`, `AppAction`, `initialAppState`, `appReducer`.

**Review findings breakdown.** 26 findings across four layers — high 0, medium 6, low 15, false 5, maybe-false 0. Two entries patched, both `low`:

- Referential-identity contract (blind-hunter, edge-case, verification-gap): `FOCUS_SET` and the cancel branch of `PICKER_FAILED` returned freshly spread objects when nothing changed, contradicting the invariant the file's own header states. Both now return `state` unchanged.
- AD-6 misquote (blind-hunter, edge-case): the `FOCUS_SET` comment justified skipping path validation with "the traversal AD-6 forbids here", but AD-6 forbids *computing* a path and sanctions *validating* one. The comment now says validation is skipped by choice.

Three items deferred, all `medium`: the cancel-after-denial status loss (an AD-6/AD-20 conflict in the spine, Story 1.5's to resolve), the absence of any committed regression check (a project-level decision the spine, the epic and Story 1.1 all already recorded), and `DEEP_DETAIL_RESOLVED`'s path-only stamp (Story 2.2 owns the resolution effect and can cancel on cleanup).

Rejected findings and their reasons: `fileKind` has no `meta.type === ''` defense — unreachable with no adapter, and the normalization is an explicit acceptance criterion of Stories 1.3 and 1.4; static-only acceptance criteria, the acceptance/verification coverage mismatch, and the `engines.node` vs. type-stripping mismatch — all real, all fixed only by editing this build's spec; unvalidated paths in `FOCUS_SET`/`FILE_SELECTED` — no dispatcher can produce one, and a tree walk is more than a direct correction; the check script asserting the derived matrix, `FolderSource.ts` reaching into Story 1.3's surface, `PICKER_FAILED`'s `reason` payload, and the spec showing modified post-commit — no bad outcome named for any. Refuted outright: the missing exhaustiveness guard (probe confirmed an eighth `AppAction` member fails `tsc` with TS2366), the unratified sticky `usingFallback` (Story 1.4's acceptance criteria state it verbatim), and `firstVisiblePath`'s dependence on AD-22 (AD-22 states exactly that rule).

**Follow-up review recommendation: false.** No patched entry was `high` and fewer than two `medium` entries were patched.

**Verification performed.**

- `npm run build` — exit 0, zero TypeScript errors, `dist/` produced. Re-run after the patches.
- `npx oxlint --deny-warnings` — exit 0, zero warnings. Re-run after the patches. `npm run lint` alone is
  not evidence: it exits 0 even when oxlint reports warnings, so only the `--deny-warnings` run is a gate.
- `node --experimental-strip-types <scratchpad>/check-1-2.mts` — prints `ok`, exit 0. Covers all 18 I/O matrix rows, asserting the "unchanged" rows by referential identity, plus non-mutation of the prior `expandedPaths` Set, the sticky-OR, sibling-prefix safety on the collapse repair (`ab/x` is not under `a`), and suffix-not-substring extension matching. A second scratchpad script re-asserted the two patched no-ops.
- All acceptance greps returned empty: upward imports from `src/lib/`, direction-named actions in `src/state/`, network/storage/env APIs in `src/`, File System Access symbols anywhere in `src/`. `'cancelled'` appears on one line only, as the `PICKER_FAILED` reason.
- Probe (applied then reverted): a `TreeNode` file literal omitting `meta.type` fails `tsc` with TS2741, confirming AD-14's required field.

**Residual risks.** The three deferred items above are the known ones. Beyond them: the reducer has no in-repo consumer until Story 1.5 wires it into `App.tsx`, so its integration with React's `useReducer` is unexercised, and `expandedPaths` being a `Set` means any future consumer that memoizes on it must rely on the reducer's new-Set-per-toggle discipline rather than on value equality.
