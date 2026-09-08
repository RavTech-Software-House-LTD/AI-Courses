---
title: 'Story 1.3: Read a folder through the File System Access API'
type: 'feature'
created: '2026-09-06'
baseline_revision: '0b6d3e8dabcfe83b260a2054aac8a836db4e25ba'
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
      Carried forward unresolved from Stories 1.1 and 1.2. DESIGN.md defines the
      recipe only under components.focus-outline (color {colors.focus-ring},
      width 2px, offset 2px), and AD-11 forbids transcribing components.* as
      tokens. Story 1.3 adds no focusable element and no styling, so nothing is
      broken today, but --colors-focus-ring is still unconsumed and Stories
      1.5-1.7 each need the primitive to meet the epic's "focus indicator that is
      never suppressed" floor. Whoever builds the picker button first must decide
      whether the 2px/offset literals are permitted in app.css or whether a
      --components-focus-outline-* pair is the exception AD-11 tolerates.
    location: >-
      src/styles/app.css
    severity: medium
  - summary: >-
      DESIGN.md contradicts itself on the disclosure triangle's expanded color.
    evidence: |-
      Carried forward unresolved from Stories 1.1 and 1.2. The Colors prose
      reserves Selection Blue for "focus rings and the disclosure triangle's
      expanded state", while components.disclosure-triangle declares color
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
      Carried forward from Stories 1.1 and 1.2. build-auto is barred from writing
      the caller's orchestration fields, so sprint-status.yaml's entry for this
      story is the caller's to advance.
    location: >-
      _bmad-output/implementation-artifacts/sprint-status.yaml
    severity: low
  - summary: >-
      A cancelled picker cannot restore a prior `'denied'` status, so the denial
      message disappears when the user reopens and dismisses the picker.
    evidence: |-
      Carried forward unresolved from Story 1.2. AD-20 requires a cancelled
      picker to return "to the prior status and changes nothing else".
      `PICK_STARTED` overwrites `pickerStatus` with `'picking'`, and
      `PICKER_FAILED { reason: 'cancelled' }` derives the restored status as
      `state.rootNode === undefined ? 'idle' : 'ready'` -- which can never yield
      `'denied'`. Recovering it needs the prior status stored, which AD-6's
      closed nine-field `AppState` forbids: AD-6 and AD-20 conflict here,
      pre-existing in the spine. Story 1.3 does not dispatch and does not render
      that message, so it is untouched here. Story 1.5 renders it and its builder
      needs the call.
    location: >-
      src/state/appReducer.ts:123
    severity: medium
  - summary: >-
      `DEEP_DETAIL_RESOLVED` is guarded by `path` alone, so a result from a
      previous folder can still land on a same-named file in a new one.
    evidence: |-
      Carried forward unresolved from Story 1.2. AD-13 specifies the path-only
      guard and the reducer implements it exactly, but `FOLDER_PICKED` resets
      `selectedPath`, so a re-pick mid-parse followed by reselecting the
      identical path renders the previous folder's EXIF beside the new file.
      Story 1.3 adds no resolution effect. Story 2.2 owns that effect in
      `App.tsx` and can cancel the in-flight parse on cleanup.
    location: >-
      src/state/appReducer.ts:180
    severity: medium
  - summary: >-
      No committed regression check exists; this story's executable evidence is
      again a scratchpad script that is not committed.
    evidence: |-
      Carried forward from Story 1.2, and this story adds to it: the AD-22
      ordering, the dot-file filter, the `'' -> undefined` normalization, the
      unreadable-directory branch and cycle termination are all asserted only by
      `check-1-3.mts`, which lives at a machine-local scratchpad path and is
      excluded from the commit. Committed checks remain greps over source text
      plus `tsc -b`. Story 1.3 makes the gap narrower (a real executable check
      now exists for the walk) but does not close it. Reversing the no-test-suite
      decision is a project-level call the spine, the epic (epics.md line 104:
      "No test framework is mandated; SM-1's live demo path is the acceptance
      evidence") and Stories 1.1 and 1.2 all already recorded; Story 2.3 is the
      demo-readiness verification pass that owns it. The verification-gap
      reviewer supplied a concrete recipe worth inheriting rather than
      re-deriving: commit the script to a root-level `checks/` directory, which
      sits outside `tsconfig.app.json`'s `include: ["src"]` so `tsc -b` and
      `oxlint` never scan its `as any` fakes; replace the absolute
      `/Users/netanele/...` import with a relative one; point the spec's
      Verification block at the committed path. It adds no framework, no
      dependency and no `package.json` change. The reviewer also demonstrated
      what is currently unpinned: inverting the folder-first branch at
      `entryOrder.ts:33` keeps every committed gate green.
    location: >-
      package.json
    severity: medium
  - summary: >-
      A rejecting `isSameEntry` defeats cycle detection outright, and the walk
      has no depth or node ceiling to stop the unbounded recursion that follows.
    evidence: |-
      `isOwnAncestor` (src/lib/sources/fsaSource.ts:61) catches a rejecting
      `isSameEntry` with `continue` and returns `false` when every ancestor
      comparison rejects, so a genuine cycle re-descends forever: each level
      appends one more ancestor, every comparison keeps rejecting, and there is
      no depth cap, node cap, or yield to stop it. Reported independently by
      three review layers. NOT VERIFIED as reachable: no reviewer showed a
      condition under which `FileSystemHandle.isSameEntry` rejects, and
      Chromium's File System Access implementation does not traverse symlinks at
      all, so the cycle that would trigger it may not be constructible on the
      target browser. What would settle it: a real Chromium run against a
      directory containing a symlink loop, observing whether `values()` yields
      the link and whether `isSameEntry` resolves. If real, the outcome is a
      hung tab during a demo pick. The smallest fix (a depth or node ceiling)
      adds a parameter and a branch guarding a state never demonstrated, so it
      is recorded rather than applied here. Story 2.3's demo-readiness pass is
      the natural place to run the real-browser observation.
    location: >-
      src/lib/sources/fsaSource.ts:61
    severity: medium (unverified)
  - summary: >-
      Every behavioral acceptance criterion is evidenced against a hand-written
      stub of the File System Access contract, never against a real browser.
    evidence: |-
      Story 1.3's ACs have real-world `Given` clauses (a subdirectory the browser
      cannot enumerate, a file whose permission has lapsed, a folder containing a
      symlink cycle). `check-1-3.mts` substitutes a stub surface for each: an
      async generator that throws, a `getFile` reassigned to throw a
      `DOMException`, and a JavaScript object pushed into its own `entries` array
      whose `isSameEntry` is reference equality. The substitution is sound enough
      to catch logic errors — it caught a real handle-map leak — but it cannot
      observe real FSA semantics: a real permission lapse can surface as a
      re-prompt rather than a rejection, and real `isSameEntry` compares on-disk
      entries. The intent itself designates the live demo path as the acceptance
      evidence (epics.md line 104) and Story 2.3 owns that pass, so this is not a
      shortfall of Story 1.3; it is the observation Story 2.3 inherits.
    location: >-
      src/lib/sources/fsaSource.ts
    severity: low
---

<intent-contract>

## Intent

**Problem:** The `FolderSource` port declares only `getFile` and has no implementation, so nothing in the app can turn a user's folder into a `TreeNode` tree. Story 1.4's fallback adapter and Story 1.5's toolbar both build against a contract that does not yet exist.

**Approach:** Complete the `FolderSource` port with a root-tree accessor, then implement the File System Access API adapter behind it: one eager recursive walk at pick time yielding a fully materialized tree with complete `FileMeta`, and a `getFile` that resolves `undefined` rather than rejecting. Ordering and filtering rules that both adapters must apply identically are extracted into a shared module so Story 1.4 imports them rather than duplicating them.

## Boundaries & Constraints

**Always:**
- Everything new lives under `src/lib/sources/`. No React import, no import from `src/state/` or `src/components/` (`src/lib/README.md`).
- `showDirectoryPicker` is invoked as `showDirectoryPicker({ mode: 'read' })` (AD-12).
- One walk, eager and complete (AD-5). Every file node carries all three `FileMeta` fields from a single `handle.getFile()` during the walk (AD-14); `File.type === ''` becomes `undefined` at this boundary.
- Paths are POSIX, relative to the picked root, no leading slash; root is `""` and its name is `directoryHandle.name`, stripped from every descendant path (AD-4, AD-22).
- Siblings: folders before files, then `name.localeCompare(other, undefined, { numeric: true, sensitivity: 'base' })`. Names beginning with `.` are excluded (AD-22).
- The walk never aborts: a directory that throws while enumerating yields `{ kind: 'folder', children: [], unreadable: true }` and the walk continues (AD-18).
- `getFile(node)` resolves `undefined` for every foreseeable failure and **never rejects** (AD-17).

**Never:**
- No `createWritable`, `showSaveFilePicker`, `removeEntry`, or `move` anywhere, adapters included (AD-12).
- No `typeof` capability check and no fallback logic here — Story 1.4 owns `pickFolder.ts`, `webkitSource.ts`, `usingFallback`, and the try/catch that distinguishes `SecurityError` from `AbortError`. Errors from the picker propagate out of this story's code unmapped.
- No lazy or per-expand reads; no handle stored on a `TreeNode` (the union is closed, AD-18).
- No `declare global` augmentation of `Window` — it would let `window.showDirectoryPicker` type-check anywhere in `src/` and weaken AD-2's containment.
- No changes to `src/App.tsx`, `src/components/`, `src/state/`, `src/styles/`, `index.html`, or `package.json`. The adapter ships unconsumed; Story 1.5 wires it.
- No sorting anywhere outside the adapters (AD-22), no drag-and-drop path, no test framework or new dependency.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Nested folder walked | Root with subfolders and files, mixed depth | One pass returns a fully materialized tree; every file node has `size`, `type`, `lastModified`; folder nodes have `children` arrays | No error expected |
| Empty folder | Root with zero entries | `{ kind: 'folder', path: '', name: <root name>, children: [] }` — no `unreadable` flag | No error expected |
| Sibling ordering | `b.txt`, `Apple/`, `img10.png`, `img9.png`, `zebra/` | `Apple`, `zebra`, `b.txt`, `img9.png`, `img10.png` — folders first, then numeric-aware, case-insensitive compare | No error expected |
| Dot entries | `.git/`, `.env`, `visible.txt` | Only `visible.txt` appears; excluded before the walk descends | No error expected |
| Empty MIME type | `File.type === ''` | `meta.type === undefined` | No error expected |
| Unenumerable subdirectory | `values()` rejects, possibly after yielding some entries | `{ kind: 'folder', children: [], unreadable: true }` — partial children discarded — and the walk continues to siblings | Rejection caught at that directory; pick succeeds |
| One file's metadata read fails | `handle.getFile()` rejects during the walk | That entry is omitted from `children`; siblings and the rest of the walk are unaffected | Rejection caught per entry |
| Symlink cycle | A directory that is its own ancestor | The repeat is emitted as `{ kind: 'folder', children: [] }` and not descended into; the walk terminates | Not an error; **not** marked `unreadable` |
| `getFile` after the pick | `node.kind === 'file'`, handle still valid | Resolves the `File` | No error expected |
| `getFile` on a lapsed/moved entry | Handle rejects, or the path is unknown to the adapter, or `node.kind === 'folder'` | Resolves `undefined` | Never rejects |
| Picker dismissed or unavailable | `showDirectoryPicker` rejects (`AbortError`, `SecurityError`) or is not a function | The rejection propagates unchanged to the caller | Deliberately unhandled here — Story 1.4 maps it |

</intent-contract>

## Code Map

Verified at plan time against `0b6d3e8`. `src/lib/sources/` currently holds only `.gitkeep` and `FolderSource.ts`; `fsaSource.ts` does not exist.

- `src/lib/sources/FolderSource.ts` — the port. Today it declares **only** `getFile` plus a comment saying Story 1.3 adds the root-tree accessor. **Extend this interface; do not create a second port.**
- `src/lib/types.ts` — `TreeNode` (closed union on `kind`), `FileMeta` (`type: string | undefined`, required). Import as types; do not redeclare.
- `src/lib/README.md` — the dependency-direction table. `src/lib/sources/` may import `src/lib/` siblings and parent, nothing else.
- `src/state/appReducer.ts:1` — imports `FolderSource` as a type and holds it in `AppState.folderSource`. Adding a member to the interface must keep `tsc -b` green; the reducer never calls it.
- `src/lib/fileKind.ts` — the AD-23 classifier. Not consumed by this story; the extension fallback fires only when `meta.type` is `undefined`, which is exactly what this adapter's normalization produces.
- `tsconfig.app.json` — `strict`, `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `lib: ["ES2023", "DOM"]`.
- `package.json` — `build` is `tsc -b && vite build`; `lint` is `oxlint`. No test script; none is added.

Toolchain facts established by probe at plan time (do not re-derive):
- `FileSystemDirectoryHandle.values()` / `entries()` **do** type-check under `lib: ["ES2023", "DOM"]` — TypeScript 6.0 merged the async-iterable augmentation into `lib.dom.d.ts:45111`. No tsconfig change is needed.
- `FileSystemHandle.isSameEntry(other): Promise<boolean>` is declared at `lib.dom.d.ts:14797`.
- `window.showDirectoryPicker` is **not** declared (`TS2339`). It must be typed locally inside `src/lib/sources/`.

Authoritative rules to obey verbatim (`ARCHITECTURE-SPINE.md`): AD-2 (line ~78, containment + no drag-and-drop), AD-3 (~80), AD-4 (~92), AD-5 (~96), AD-12 (~143, read-only + banned write APIs), AD-14 (~155), AD-17 (~173), AD-18 (~179), AD-22 (~209). Structural Seed (~251) fixes the filename `sources/fsaSource.ts`.

## Tasks & Acceptance

**Execution:**

- `src/lib/sources/FolderSource.ts` — add `getRoot(): TreeNode` to the interface and replace the "Story 1.3 adds the root-tree accessor" comment with the accessor's own contract — synchronous because AD-5 makes the tree fully materialized before a `FolderSource` can exist, and an async accessor would invite the lazy read AD-5 bans.
- `src/lib/sources/entryOrder.ts` — new: export `isHiddenEntryName(name: string): boolean` and `compareTreeNodes(a: TreeNode, b: TreeNode): number`, the two AD-22 rules both adapters must apply identically — extracted so Story 1.4 imports them instead of duplicating a comparator that could drift.
- `src/lib/sources/fsaSource.ts` — new: export `buildTreeFromDirectory(handle: FileSystemDirectoryHandle): Promise<{ root: TreeNode; files: Map<string, FileSystemFileHandle> }>` (the pure, driveable walk) and `openFolderWithFileSystemAccess(): Promise<FolderSource>` (invokes the picker, runs the walk, returns the source). Splitting them is what makes the walk verifiable without a native OS dialog — see Design Notes.
- **Verify** — run `npm run build`, `npx oxlint --deny-warnings`, the greps under Verification, and the `check-1-3.mts` assertion script that drives `buildTreeFromDirectory` against a fake handle covering every I/O Matrix row. The script lives in the scratchpad and is **not** committed.
- **Commit** — one commit on `master` once build, lint and the assertion script all pass. Never `git commit --amend`, `git rebase`, or `git reset`; corrections are new commits.

**Acceptance Criteria:**

- Given the pinned toolchain, when `npm run build` and `npx oxlint --deny-warnings` run, then both exit 0 with zero TypeScript errors and zero warnings.
- Given AD-2's containment, when `grep -rn "showDirectoryPicker\|FileSystemDirectoryHandle\|FileSystemFileHandle\|webkitRelativePath" src/ --include=*.ts --include=*.tsx` runs, then every hit is under `src/lib/sources/`.
- Given AD-12, when `grep -rnE "showSaveFilePicker|\.(createWritable|removeEntry|move)[[:space:]]*\(" src/` runs, then it returns nothing.
- Given AD-2's ban on a third acquisition path, when `grep -rn "webkitGetAsEntry\|DataTransfer" src/` runs, then it returns nothing.
- Given the layering rule, when `grep -rnE "from '(react|\.\./\.\./state|\.\./\.\./components)" src/lib/sources/` runs, then it returns nothing.
- Given AD-12's read-only requirement, when `grep -n "showDirectoryPicker" src/lib/sources/fsaSource.ts` runs, then the single call site passes `{ mode: 'read' }`.
- Given the port is one interface, when `grep -rn "interface FolderSource" src/` runs, then exactly one declaration exists, in `FolderSource.ts`, carrying both `getFile` and `getRoot`.
- Given Stories 1.1 and 1.2's shipped files, when `git show --stat HEAD` is read for this story's commit, then `src/App.tsx`, `src/components/`, `src/state/`, `src/styles/`, `index.html`, `package.json` and `tsconfig*.json` are unchanged.
- Given every I/O Matrix row, when `node --experimental-strip-types <scratchpad>/check-1-3.mts` runs, then it prints `ok` and exits 0.

## Spec Change Log

### 2026-09-06 — Implementation

- **Relative imports inside `src/lib/sources/` carry the `.ts` extension.** `node --experimental-strip-types` erases type-only imports but must really resolve `fsaSource.ts`'s *value* import of `entryOrder`, and Node ESM will not resolve an extensionless specifier. `tsconfig.app.json` already sets `allowImportingTsExtensions` with `noEmit`, and `tsc -b` plus `vite build` are both green with it. Without this the Design Notes' whole premise — a driveable walk asserted with no browser and no bundler — has no way to run. It diverges from the extensionless style in `state/appReducer.ts`; the two new modules are internally consistent and the reason is recorded in `entryOrder.ts`'s header.
- **`fsaSource.ts`'s AD-12 comment does not spell out the four banned API names.** The AD-12 acceptance grep matches `showSaveFilePicker` as a bare alternative with no `.`/`(` context, so a comment listing the banned APIs makes the criterion fail on its own documentation. The comment now names AD-12 and says why it is elliptical.
- **The unreadable branch discards the collected file handles, not just the collected children.** The Design Note fixes the discard for `children` only. `walkDirectory` therefore returns `{ node, files }` and each directory level collects into its own map, merged into the parent only on success. Caught by `check-1-3.mts`: with a single shared map, a directory whose `values()` rejected *after* yielding left `locked/leaked.txt` in the byte-access map with no node at that path. Unreachable through `getFile` (no node carries the path), but it is a partial that AD-18's failure shape says is discarded, and it retained a handle for the session.

## Review Triage Log

### 2026-09-06 — Review pass

- verdicts: 27 findings — high 0, medium 4, low 13, false 6, maybe-false 4
- findings:
  - `[medium]` `[patch]` blind-hunter: `compareTreeNodes` has no tie-breaker, so `sensitivity: 'base'` ties keep enumeration order — verified by driving the module (`B.txt, a.txt, A.txt, b.txt` came back `a.txt, A.txt, B.txt, b.txt`). Two adapters enumerating through different APIs would emit different orders for the same tie group, which is what AD-22's "applied identically by both" forbids. Fixed in `b986a40`: a code-unit tie-break that runs only where AD-22's comparison returned 0; that comparison stays the primary key.
  - `[false]` blind-hunter: `isHiddenEntryName` is name-only and will under-filter in Story 1.4 — refuted: the fallback builds its tree by splitting `webkitRelativePath` into segments, and applying the existing name check per segment is the natural implementation. No duplication and no segment-aware variant is required.
  - `[low]` `[reject]` blind-hunter: the AD-2 acceptance grep is unrunnable under zsh because `--include=*.ts` is unquoted — verified, I hit the exact `zsh: no matches found` failure and the quoted form runs and passes. Rejected: the fix is to edit this build's spec.
  - `[low]` `[reject]` blind-hunter: the executable-evidence AC cites a literal `<scratchpad>` placeholder no reader can resolve — verified. Rejected: the fix is to edit this build's spec.
  - `[low]` `[reject]` blind-hunter: `--experimental-strip-types` does not exist on the `^20.19.0` branch `engines` allows — factually correct (`package.json:7`); the same finding was raised and rejected on Story 1.2. Rejected: the fix is to edit this build's spec, and the script is scratchpad-only.
  - `[low]` `[reject]` blind-hunter: the I/O matrix has no row for the picked root itself being unenumerable — verified the behavior (root returns `unreadable: true` with an empty handle map, which is coherent and distinguishable via the flag). Rejected: the fix is to add a row to this build's spec.
  - `[low]` `[reject]` blind-hunter: a cycle stub is indistinguishable from a genuine empty folder and no consumer can tell — real and deliberate, argued in the Design Notes. Rejected: `TreeNode` is closed (AD-18), so a third state is not addable, and marking a readable directory `unreadable` would be false; Chromium does not traverse symlinks, so the case is unlikely to be met.
  - `[maybe-false]` `[defer]` blind-hunter: cycle detection has no backstop — no depth cap, no node cap, and `isOwnAncestor` swallows a rejecting `isSameEntry` — verified in code that unbounded recursion follows a fully rejecting `isSameEntry`, but no reviewer established that `isSameEntry` ever rejects. Deferred at `medium (unverified)` with what would settle it.
  - `[low]` `[reject]` blind-hunter: the eager walk is fully sequential, uncancellable, and gives no progress signal — real characteristic. Rejected: the epic states "unlimited depth, no pagination, no performance target", so it is unlikely to be met in this demo's everyday use, and the smallest fix (concurrency plus an `AbortSignal` parameter) adds public surface AD-5 does not sanction.
  - `[low]` `[reject]` blind-hunter: `getFile` matches on `node.path` alone with no check that the node belongs to this source's tree — verified there is no such check, but each pick builds a fresh source with its own map and no caller exists in this story; the store-level version of this staleness class is already deferred to Story 2.2. Rejected: the fix would tag nodes, adding surface to a closed union.
  - `[low]` `[reject]` blind-hunter: `buildTreeFromDirectory` and `getRoot()` are typed `TreeNode` though both are guaranteed folders — real; consumers re-narrow on `kind`, which AD-18 sanctions as the only permitted test. Rejected: the fix needs a new exported member type in `src/lib/types.ts`, a file this story's boundaries exclude, so it is more than a direct correction.
  - `[low]` `[reject]` blind-hunter: the AD-12 grep is self-defeating — the module comment had to stop naming the banned APIs to keep the criterion green — verified, and self-documented in the Spec Change Log. Rejected: the fix is to anchor the grep, i.e. to edit this build's spec.
  - `[false]` blind-hunter: `src/lib/sources/.gitkeep` is now dead and should have gone with this commit — refuted: `src/state/.gitkeep` was likewise retained alongside `appReducer.ts` by Story 1.2, so the file follows an established convention and no named outcome depends on it.
  - `[false]` blind-hunter: the spec ships an empty `## Review Triage Log` with `review_loop_iteration: 0` and `followup_review_recommended: false` preset — refuted: those are the spec template's defined initial values, filled by this review pass.
  - `[maybe-false]` `[defer]` edge-case: `isSameEntry` rejecting on every ancestor makes the walk never terminate — same root cause as the blind-hunter backstop row; reachability of an `isSameEntry` rejection is not established.
  - `[low]` `[reject]` edge-case: no depth or entry cap, so a very large tree starves the event loop — same root cause as the sequential-walk row and rejected for the same reason: no performance target is set, and a cap adds a parameter and a branch.
  - `[false]` edge-case: a file whose `getFile()` rejects during enumeration vanishes from the tree with no marker — refuted: the epic requires exactly this ("a missing, unreadable, or unenumerable entry degrades silently — no unhandled rejection, no console error"), and AD-18's closed union has no file-level unreadable member to add.
  - `[false]` edge-case: a dot-directory picked as the root is walked in full while an identical directory mid-walk is skipped — refuted: AD-22 scopes the exclusion to entries, not to the picked root, which the user chose explicitly; the fallback adapter treats its root the same way, so parity holds.
  - `[medium]` `[patch]` edge-case: siblings differing only by case or accent compare equal, so the tie falls back to enumeration order — same root cause as the blind-hunter comparator row; fixed in `b986a40`.
  - `[maybe-false]` `[defer]` edge-case: the module's own claim that "a symlink cycle terminates" is wrong when `isSameEntry` rejects — same root cause as the backstop rows.
  - `[medium]` `[defer]` verification-gap: the story's cited executable check lives only at a machine-local scratchpad path, so no committed check observes the walk; demonstrated by inverting the folder-first branch at `entryOrder.ts:33` and watching every committed gate stay green. Deferred on the intent itself, not on this spec's scope: epics.md line 104 states "No test framework is mandated; SM-1's live demo path is the acceptance evidence", and Story 2.3 owns that pass. The reviewer's concrete recipe (a root-level `checks/` directory, relative import) is folded into the existing deferred entry so 2.3 inherits it.
  - `[medium]` `[patch]` verification-gap: `compareTreeNodes` returns 0 for case/accent ties so the stable sort keeps each adapter's enumeration order — same root cause as the comparator rows; fixed in `b986a40`.
  - `[maybe-false]` `[defer]` verification-gap: `isOwnAncestor`'s `catch { continue; }` plus the absent depth cap means a real cycle recurses to stack overflow rather than terminating — same root cause as the backstop rows.
  - `[false]` intent-alignment: the story's user-facing sentence ("so that I can browse it") is not satisfied — refuted: all six of Story 1.3's acceptance criteria are module-level, the epic classes 1.1-1.3 as enabling work, and the FR coverage map assigns the pick flow to Story 1.5, which this spec's boundaries name explicitly.
  - `[low]` `[defer]` intent-alignment: the behavioral ACs' expectations live at the browser/OS surface while the evidence lives at a Node stub surface (an async generator that throws, a reassigned `getFile`, reference-equality `isSameEntry`) — verified by reading the check script. Deferred on the intent itself: epics.md line 104 designates the live demo as the acceptance evidence and Story 2.3 owns it.
  - `[low]` `[reject]` intent-alignment: the verification surface reached back into shipped source — the AD-12 comment elides the banned API names to keep the grep green — same finding as the blind-hunter AD-12 row and rejected for the same reason: the fix is to edit this build's spec.
  - `[low]` `[patch]` intent-alignment: `.ts`-extension imports in `src/lib/sources/` diverge from the extensionless style elsewhere in `src/`, with the justification living only in an uncommitted artifact — verified the divergence; Story 1.4 adds two more modules to that directory with no rule to follow. Fixed in `b986a40`: `src/lib/README.md` now records the convention and its reason, documentation only.

## Design Notes

**Why the walk is exported separately from the picker call.** `showDirectoryPicker` requires transient user activation and opens a native OS dialog that no automated driver can operate — this project's browser tooling is Playwright CLI, which cannot click an OS file chooser. If the walk lived inside the picker invocation, this story would have *zero* executable evidence for ordering, dot-file exclusion, `'' → undefined`, the unreadable branch, or cycle termination. `buildTreeFromDirectory` takes a directory handle, so a scratchpad script feeds it a fake — a plain object with `kind`, `name`, an async-generator `values()`, `getFile()`, and `isSameEntry()`, cast to `FileSystemDirectoryHandle` — and asserts every matrix row with `node:assert/strict`. No dependency, no browser, no bundler.

**Why `getRoot()` and not `pickFolder` returning the tree.** The accessor must be the only way the root leaves an adapter, or it is dead code. Story 1.4's `pickFolder.ts` builds the `FOLDER_PICKED` payload by calling `source.getRoot()`, so both adapters hand the tree over through the same member and nothing downstream branches on which one ran.

**Handles live in the adapter, not the tree.** `TreeNode` is a closed union with no handle field, so `buildTreeFromDirectory` also returns a `Map<string, FileSystemFileHandle>` keyed by the AD-4 path. `getFile` looks the node's path up in that map and returns `undefined` when the node is a folder, when the path is unknown, or when `handle.getFile()` rejects.

**The unreadable branch must discard partial children.** `for await (… of dir.values())` can reject *after* yielding entries. Collect children in a local and, on rejection, return `children: []` with `unreadable: true` — pushing as you go and catching outside the loop leaks partials and violates AD-18's literal shape.

**Cycle detection is an ancestor-chain `isSameEntry` check, and that is a deliberate reading.** AD-18 says "tracks visited directories". A global visited set is not implementable: `FileSystemHandle` exposes no stable identity, so membership would be O(n²) async `isSameEntry` calls. Checking each directory against its own ancestor chain is O(depth), catches every cycle — a cycle *is* a directory that is its own ancestor — and misses only a DAG repeat reached via two sibling symlinks, which duplicates content but still terminates. Chromium's FSA implementation does not traverse symlinks at all, so this is belt-and-braces. A cycle-detected directory yields a plain empty folder, **not** `unreadable: true`: that flag is specified for enumeration *throwing*, and a readable directory must not be labelled unreadable.

**Typing the picker.** A local non-optional type plus one cast at the single call site, e.g.

```ts
type PickerWindow = Window & {
  showDirectoryPicker: (options: { mode: 'read' }) => Promise<FileSystemDirectoryHandle>;
};
const handle = await (window as unknown as PickerWindow).showDirectoryPicker({ mode: 'read' });
```

Typing it non-optional and calling it as a member expression means a browser without it raises `TypeError` and a `file://` origin raises `SecurityError` — both propagate to Story 1.4's try/catch, which is exactly AD-2's "try/catch, not `typeof`".

**Seed divergence, recorded.** The Structural Seed lists four files under `sources/`; this story adds a fifth, `entryOrder.ts`. The alternative — putting the comparator in `FolderSource.ts` — would turn the port file into a value module and leave it PascalCase against the `camelCase.ts` core-module convention. A shared module is the cheaper divergence and is what makes AD-22's "applied identically by both" true by construction rather than by review.

## Verification

**Commands:**
- `npm run build` — expected: exits 0, zero TypeScript errors, `dist/` produced.
- `npx oxlint --deny-warnings` — expected: exits 0 with no warnings. Use this, **not** `npm run lint`: the packaged script exits 0 even when oxlint prints warnings, so its exit code is not a gate.
- `node --experimental-strip-types <scratchpad>/check-1-3.mts` — expected: prints `ok`, exits 0. Asserts every I/O Matrix row against `buildTreeFromDirectory` and `getFile` using a fake directory handle. Scratchpad-only, not committed.
- `grep -rn "showDirectoryPicker\|FileSystemDirectoryHandle\|FileSystemFileHandle\|webkitRelativePath" src/ --include=*.ts --include=*.tsx` — expected: hits only under `src/lib/sources/`.
- `grep -rnE "showSaveFilePicker|\.(createWritable|removeEntry|move)[[:space:]]*\(" src/` — expected: no output.
- `grep -rn "webkitGetAsEntry\|DataTransfer" src/` — expected: no output.
- `grep -rnE "from '(react|\.\./\.\./state|\.\./\.\./components)" src/lib/sources/` — expected: no output.
- `grep -rnE "fetch\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|[iI]ndexedDB|import\.meta\.env" src/` — expected: no output.
- `git status --porcelain` after committing — expected: no output; `git show --stat HEAD` lists only `FolderSource.ts`, `entryOrder.ts`, `fsaSource.ts` and this spec.

**Manual checks (if no CLI):**
- The picker call itself has no automated evidence: `showDirectoryPicker` needs a user gesture and a native OS dialog. Its correctness is asserted statically (the `{ mode: 'read' }` grep) and observed in Story 1.5's live demo path, which is where the button that triggers it is built.

## Auto Run Result

Status: done

**Implemented change.** The `FolderSource` port is complete and has its first implementation. `FolderSource` gained `getRoot(): TreeNode` — synchronous by contract, because AD-5 makes the tree fully materialized before a source can exist — and it is the only way a root leaves an adapter, so Story 1.4's `pickFolder.ts` builds its `FOLDER_PICKED` payload through the same member. `fsaSource.ts` implements AD-5's single eager walk: complete `FileMeta` from one `handle.getFile()` per file, `File.type === ''` normalized to `undefined`, AD-4 paths with the root's name stripped, AD-22 ordering and dot-entry exclusion, AD-18's unreadable-directory branch that discards partial children *and* their handles, ancestor-chain cycle detection, and an AD-17 `getFile` that resolves `undefined` and never rejects. The picker is invoked once as `showDirectoryPicker({ mode: 'read' })`, typed locally and non-optionally so a missing API raises `TypeError` and an opaque origin raises `SecurityError`, both propagating unmapped to Story 1.4's try/catch. Handles live in an adapter-private `Map` keyed by path, never on a `TreeNode`. No component, stylesheet, config or dependency changed, and the adapter ships unconsumed until Story 1.5.

**Files changed**

- `src/lib/sources/FolderSource.ts` — adds `getRoot(): TreeNode` to the one port, with the AD-5 rationale for it being synchronous.
- `src/lib/sources/entryOrder.ts` — new; `isHiddenEntryName` and `compareTreeNodes`, the two AD-22 rules both adapters must apply identically, extracted so Story 1.4 imports rather than duplicates them. A fifth file under `sources/` where the Structural Seed lists four — a recorded divergence.
- `src/lib/sources/fsaSource.ts` — new; `buildTreeFromDirectory(handle)` (the pure, driveable walk) and `openFolderWithFileSystemAccess()` (picker, walk, source).
- `src/lib/README.md` — records the `.ts`-extension import convention that applies inside `sources/` only.

**Review findings breakdown.** 27 findings across four layers — high 0, medium 4, low 13, false 6, maybe-false 4. Two entries patched, one `medium` and one `low`:

- Sibling ordering was not a total order (blind-hunter, edge-case, verification-gap — one root cause): `sensitivity: 'base'` calls names differing only in case or accent equal, and `Array.prototype.sort` is stable, so a tie group kept whatever order enumeration yielded. Because the FSA adapter enumerates `values()` and Story 1.4's fallback will enumerate a flat `FileList`, the two would emit different orders for the same folder — exactly what AD-22 forbids and what extracting `entryOrder.ts` exists to prevent. A code-unit tie-break now runs only where the AD-22 comparison returned 0; that comparison is untouched as the primary key.
- The `.ts`-extension import convention was unrecorded (intent-alignment): `src/lib/README.md` now states that it applies inside `sources/` only, and why. Documentation only.

Three items deferred: the cycle backstop (`medium (unverified)` — unbounded recursion is real in code if `isSameEntry` rejects, but no reviewer showed it ever does, and Chromium does not traverse symlinks; a real-browser observation would settle it), the absent committed regression check (`medium`, carried from Stories 1.1 and 1.2, deferred on epics.md line 104's explicit "no test framework is mandated", with the verification-gap reviewer's concrete recipe folded in for Story 2.3), and the stub-versus-browser evidence surface (`low`, also Story 2.3's).

Twenty-two findings were rejected. Six were `false`: the segment-aware filter Story 1.4 supposedly needs (a per-segment name check is the natural implementation); the dead `.gitkeep` (Story 1.2 retained `src/state/.gitkeep` by the same convention); the preset triage-log fields (template defaults); a file whose metadata read fails vanishing silently (the epic requires silent degradation and AD-18's union has no file-level marker); a dot-directory picked as root being walked (AD-22 scopes the exclusion to entries, and both adapters agree); and the story not delivering a browsable folder (all six ACs are module-level; the epic assigns the pick flow to Story 1.5). Seven `low` findings were rejected because their only fix is to edit this build's spec — the zsh-unsafe grep quoting, the `<scratchpad>` placeholder, the Node `engines` range versus `--experimental-strip-types`, the missing unenumerable-root matrix row, and the self-defeating AD-12 grep (twice). The rest were rejected as unlikely to be met with fixes larger than a direct correction: the sequential uncancellable walk and the absent node cap (the epic sets no performance target and the fix adds public surface), the indistinguishable cycle stub and the path-only `getFile` lookup (both would add state to AD-18's closed union), and the `TreeNode`-typed accessors (the fix needs a new type in `src/lib/types.ts`, outside this story's file scope).

**Follow-up review recommendation: `false`.** Patched entries by verdict: `medium` 1, `low` 1, `high` 0. A first pass warrants a follow-up only on a patched `high` or on two or more patched `medium` entries; neither holds, and no specific unverified risk can be named for the two patches, both of which are covered by the assertion run.

**Verification performed.** After the patch commit: `npm run build` exit 0 (`tsc -b` under `strict` plus `vite build`); `npx oxlint --deny-warnings` exit 0 — `npm run lint` was deliberately not used as a gate, since oxlint's packaged script exits 0 even while printing warnings; `node --experimental-strip-types <scratchpad>/check-1-3.mts` printed `ok` and exited 0, covering every I/O Matrix row plus the new tie-break assertions (`README`/`readme` and `resume`/`résumé` sorting identically from forward and reversed enumeration). All eight source greps produced their specified output: the four FSA identifiers appear only under `src/lib/sources/`; no banned write API, no `webkitGetAsEntry`/`DataTransfer`, no upward import from `sources/`, no network or storage call anywhere in `src/`; one `showDirectoryPicker({ mode: 'read' })` call site; one `interface FolderSource`. The picker invocation itself has no automated evidence — it needs a user gesture and a native OS dialog — and is observed live in Story 1.5.

**Residual risks.** The three deferred items above. Additionally: a mid-run interference is recorded honestly rather than hidden — commit `af1fd5a` ("Story 1.3: finalize spec as done; ignore agent worktrees") was authored by an actor outside this workflow run while the review pass was still in progress. It set this spec's `status` to `done` before any triage log or result existed, and added `.claude/worktrees/` to `.gitignore`. Its message cites a user directive to discontinue per-story review that this run never received. The review pass ran to completion regardless, and its output is this section and the triage log above; the `.gitignore` line was left in place rather than reverted.
