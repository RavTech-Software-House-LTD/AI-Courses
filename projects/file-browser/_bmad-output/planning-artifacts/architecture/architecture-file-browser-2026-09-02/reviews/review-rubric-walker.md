---
review-of: ARCHITECTURE-SPINE.md
reviewer: rubric-walker
date: 2026-09-05
verdict: structurally sound — one load-bearing hole in adapter equivalence, plus two unfixed dimensions
---

# Spine Review — File Browser (rubric walk)

Reviewed: `_bmad-output/planning-artifacts/architecture/architecture-file-browser-2026-09-02/ARCHITECTURE-SPINE.md`
Grounding read: `prd.md` (FR-1..FR-4, §5 non-goals, §6.2, §8 open questions), `DESIGN.md`, `EXPERIENCE.md`, `.memlog.md`.

## Verdict

The spine is a genuine spine, not a design doc in disguise. It picks the right paradigm for the one real variability in this app, and AD-4 (path identity), AD-7 (deep-detail union), AD-10 (ARIA treeview) and the Stack table are clean, enforceable passes. Two of the eight checklist items pass outright (4, 5).

It fails on one item that matters: **AD-2's Rule fixes the `TreeNode` *shape* across the two adapters but not its *content contract*, so it does not actually prevent the divergence it claims to prevent.** Two secondary dimensions the spine claims to own — where a `pickerStatus` value comes from, and where the deep-detail result lives — are named but not decided.

---

## 1. Does it fix the real divergence points for EPICS/STORIES, and miss none?

**Mostly — with one significant miss.**

Correctly fixed: picker-path variability (AD-2/AD-3), node identity (AD-4), eager-vs-lazy enumeration (AD-5), state ownership (AD-6), deep-detail return contract (AD-7), extension mechanism for deferred types (AD-8), parsing thread (AD-9), tree DOM contract (AD-10), token source (AD-11), envelope (AD-12). These are the right dimensions for a two-pane browser-only app, and each names a plausible divergence rather than a preference.

### FINDING 1 — CRITICAL: AD-2 fixes the shape of `TreeNode` but not its content, so the port's equivalence claim is unenforced

AD-2's Rule: *"Both … implement a single `FolderSource` interface returning the same `TreeNode` shape."* Same shape is not the same tree. The two sources have materially different capability envelopes, and every difference below is a place two independently built adapters will diverge while both satisfy the stated Rule:

- **Empty directories.** `webkitdirectory` yields a flat list of files, from which directory nodes must be *synthesized* out of relative paths. A directory containing no files has no path segment to synthesize from and therefore cannot exist in the fallback tree. The File System Access API enumerates directory handles directly and *will* produce it. This is not hypothetical: `EXPERIENCE.md` § State Patterns specifies a **"Folder picked, zero entries → sidebar shows 'This folder is empty.'"** state. On the fallback path that state is unreachable for any nested empty folder, and the two browsers show structurally different trees for the same folder — precisely the silent fallback rot AD-2 exists to stop.
- **Child ordering.** Neither source guarantees an order the other matches, and the spine names no ordering rule (alphabetical? case-insensitive? folders-before-files, per the Finder framing in `DESIGN.md`?). Two adapter stories will each pick something locally reasonable and produce different-looking trees; a third story (the tree component) may also sort, producing a third answer.
- **What counts as an entry.** Dotfiles, `.DS_Store`, symlinks, and OS junk are unaddressed. Filtering in one adapter and not the other is invisible until demo day.
- **Root name.** The toolbar must display the picked folder's name (`EXPERIENCE.md` § Component Patterns, and FR-1's consequence "the app has the folder's name"). AD-4 fixes the root's *path* as `""` but says nothing about where its *name* comes from — `handle.name` on one path, the first segment of `webkitRelativePath` on the other, absent entirely if the fallback returns zero files.

**Why this is critical rather than high:** AD-2 and AD-3 are the spine's central bet. AD-3 already demonstrates the author understands this failure mode — it exists precisely because "same shape" wasn't enough for byte access. The same reasoning was not extended to tree content.

**Suggested shape of a fix** (not prescribing the answer): extend AD-2's Rule with a normalization clause — a single stated ordering, a stated entry-inclusion policy, a stated rule for the root's name, and an explicit acknowledgement of what the fallback path *cannot* represent, so `EXPERIENCE.md`'s empty-folder state is either satisfied on both paths or knowingly scoped to one.

### FINDING 2 — HIGH: the source of image pixel dimensions is unfixed, and both plausible routes collide with stated constraints

FR-4 requires pixel width/height. `EXPERIENCE.md` § State Patterns requires Width/Height to render for **"File selected — image, EXIF absent."** So dimensions must be obtainable *independently of EXIF tags*. The spine never says how, and the two obvious routes are each foreclosed or unmentioned:

- Decoding via an `<img>` element or `createImageBitmap` requires an object URL or blob decode — and the Deferred section states object-URL lifecycle is *"deliberately avoided."* AD-9 additionally bans `OffscreenCanvas`.
- Reading dimensions from container headers via `exifreader` is never stated as the intended route, and its coverage across the formats FR-4 names ("jpg/png at minimum") is not asserted anywhere in the spine.

This is exactly the "two units could choose incompatibly" test: the `imageDetail.ts` story and the `ExifBlock` story can be built against different assumptions about whether dimensions are always present. It is also non-obvious and a real trade-off (format coverage vs. resource lifecycle), so it belongs in the spine rather than under Deferred. A one-line clause in AD-9 or AD-7 naming the dimension source — and reconciling it with the object-URL deferral — closes it.

### FINDING 3 — MEDIUM: `pickerStatus` is named as store state but has no value domain

AD-6 lists `pickerStatus` as one of six fields the single store owns. The Errors convention names exactly one value: `'denied'`. `EXPERIENCE.md` requires four distinguishable conditions:

| Condition | Source | Required behavior |
|---|---|---|
| Cold / idle | State Patterns, "Cold open" | Picker trigger only |
| Dialog open | Component Patterns, folder-picker button | Button *"disabled/no-op while a picker dialog is already open"* |
| Cancelled | State Patterns, "Picker dismissed / cancelled" | **No state change**, never an error |
| Denied | State Patterns, "Picker permission denied" | Single inline destructive-colored message |

The spine fixes the *action* names (`PICKER_FAILED`) but not the state enum they produce. Two stories — the toolbar and the reducer — will each invent one. This is squarely inside a dimension AD-6 explicitly claims. Enumerating the union in AD-6 costs one line.

### FINDING 4 — MEDIUM: the deep-detail result has no owner, no staleness rule, and no pending state

AD-7 fixes what deep-detail extraction *returns*; AD-8 fixes *who dispatches* to it. Neither fixes where the resolved value lives or how an in-flight resolution is handled:

- AD-6's enumerated store fields omit any deep-detail or pending field, while AD-6's Rule bans below-root `useState` for *"anything another component can observe."* Whether `DeepDetail` qualifies is left to the reader.
- Selecting image A then image B before A resolves is unaddressed. `EXPERIENCE.md` § Component Patterns says the detail pane *"fully replaces its contents on every new file selection"* — a promise a late-landing promise silently breaks.
- No pending/loading treatment is specified. `EXPERIENCE.md` deliberately specifies no loading state for the *tree* (folder read is assumed fast); it makes no such statement about byte-reading parse, which AD-3/AD-5 confirm is genuinely async.

### FINDING 5 — MEDIUM: how a deep-detail handler obtains the `FolderSource` is unfixed

AD-6 places `folderSource` in the store. AD-3 requires every byte-reading call site to go through `FolderSource.getFile`. The Structural Seed diagram draws `IMG --> PORT`, and the sequence diagram collapses the question into a self-call, `R->>R: FolderSource.getFile(node) → parse`. Neither says whether the source is *passed into* the handler (registry/handler signature takes it) or *reached* as a module-level singleton in `src/lib/sources/`. A singleton would violate AD-6's single-store rule while satisfying every rule as literally written. Fixing the handler signature in AD-8 resolves it.

---

## 2. Is every AD's Rule enforceable, and does it prevent its stated divergence?

**Enforceable: yes, with one exception.** Each Rule is written as something a reviewer can point at — a forbidden identifier (AD-2, AD-12), a required field (AD-4), a required DOM attribute (AD-10), a required union (AD-7), a banned construct (AD-9, AD-11). This is the strongest part of the document.

**Prevents its stated divergence:** all but AD-2, per Finding 1 — its Rule is enforceable (a reviewer can grep for `webkitRelativePath` outside `src/lib/sources/`) yet insufficient to produce the equivalence it promises.

Minor notes:

- **AD-5, LOW:** *"Async work is confined to the pick itself and to `getFile`"* is inaccurate — parsing (AD-7/AD-9) is also async and downstream of `getFile`. Harmless as written, but it is the sentence a reader would cite when arguing that no pending state can exist (Finding 4).
- **AD-2, LOW:** *"observable in exactly one place: the boolean that drives the fallback badge"* — the field is `usingFallback` in AD-6's list; naming it in AD-2 makes the rule greppable rather than descriptive.
- **AD-9, LOW (cosmetic):** the `[ADOPTED]` tag sits on the **Binds** line (`FR-4 [ADOPTED]`) rather than the heading, where AD-1 carries it. Inconsistent tagging invites the question of whether the other ten ADs are un-adopted.

---

## 3. Could anything under Deferred let two units diverge?

**Almost clean; one item.**

Clean: additional deep-detail types (AD-8 makes them additive), virtualization (no perf target in PRD §4.2, no cross-unit consequence), dark mode / breakpoints (confirmed decisions upstream, not omissions), thumbnails (out of FR-4's scope), hosting/CI (see item 6).

### FINDING 6 — LOW/MEDIUM: deferring "a test suite and its framework" defers a shared choice, not just an activity

Deferring *whether to test* has no divergence consequence. Deferring *which framework* does: the moment any story writes a test, it picks Vitest or Jest or node:test, and a second story picks differently. A single clause — "no test framework is adopted; if one becomes necessary it is X" — removes the risk at zero cost. Note PRD §8 Q1 (rubric unknown) makes this more likely than the Deferred bullet implies.

---

## 4. Is named tech verified-current, with nothing asserted without a version?

**PASS.** Every named runtime and build dependency carries a pinned version in the Stack table: Node ≥ 20.19 / ≥ 22.12, Vite 8.2.2, React / React DOM 19.2.8, TypeScript 7.0.2, `@vitejs/plugin-react` 6.1.1, `exifreader` 4.44.1. Versions were web-checked 2026-09-05 per the memlog and are not re-checked here.

No technology is asserted anywhere in the document without a version behind it: `exifreader` appears unversioned in AD-9 and in two diagrams, but the Stack table is the single source and pins it. The negative choices (no CSS-in-JS, no Tailwind, no UI library, no worker) name no versions because they name no adopted tech — correct. The scaffold command and the explicit non-use of `react-compiler-ts` are dated and sourced.

---

## 5. Does it cover FR-1 through FR-4?

**PASS.** The Capability → Architecture Map routes each FR to a location and a governing set of ADs, and the mapping holds up against the PRD:

| FR | Covered by | Assessment |
|---|---|---|
| FR-1 Select a local folder | AD-2, AD-3, AD-5, AD-12; `pickFolder` + both adapters, Toolbar, FallbackBadge | Covered; fallback is first-class, matching `EXPERIENCE.md`'s "not a failure" framing. Gaps are content-level (Finding 1), not coverage-level. |
| FR-2 Browse as a tree | AD-4, AD-5, AD-6, AD-10 | Covered, and AD-10 goes beyond the PRD to satisfy `EXPERIENCE.md`'s accessibility floor. Ordering unfixed (Finding 1). |
| FR-3 Free metadata | AD-4, AD-6, AD-11 + conventions (sizes & dates, absence) | Covered well. The "raw in state, humanize at render" and "absent ⇒ `undefined`, row not rendered" conventions directly implement `EXPERIENCE.md`'s metadata-row and section-heading rules. |
| FR-4 Dimensions + EXIF | AD-3, AD-7, AD-8, AD-9 | EXIF path covered precisely, including the empty-tags-is-`'ok'` clarification that prevents the real bug. **Dimensions path unfixed** (Finding 2). |

The PRD's non-goals (§5) are held by AD-12 explicitly, including "file bytes never leave the page" — a good, greppable rendering of a policy statement.

---

## 6. Is every dimension this altitude owns decided, deferred, or an open question?

**Broadly yes.** Walking the dimensions:

| Dimension | Status |
|---|---|
| Paradigm / boundaries | Decided (paradigm statement + layer table + AD-1) |
| State mutation | Decided (AD-6) — except the `pickerStatus` domain (Finding 3) and deep-detail ownership (Finding 4) |
| Shared-data ownership | Decided (AD-4 identity, AD-2/AD-3 port) — content contract unfixed (Finding 1) |
| Error semantics | Decided (AD-7 + Errors convention; cancel-is-not-an-error is correctly carried from `EXPERIENCE.md`) |
| Extension / future types | Decided (AD-8) |
| Accessibility | Decided (AD-10) |
| Visual tokens | Decided (AD-11) |
| **Operational / environmental envelope** | **Decided, not silent.** AD-12 fixes it affirmatively — static build output, no network of any kind, no storage, no runtime config beyond Vite's `DEV`/`PROD`, no telemetry — and the Deferred bullet correctly reduces hosting/CI/environments to logistics with no architectural consequence. The one sub-gap is that no target-browser baseline is stated, and that is correctly carried as Open Item 2 (PRD §8 Q3) rather than dropped. This item passes. |
| Concurrency / async | Partially silent (Finding 4) |
| Testing | Deferred; framework choice under-specified (Finding 6) |
| Lint / formatting | Silent, but code-owned at this altitude (the `react-ts` template supplies a baseline) — not a finding |
| i18n / logging | Decided in the conventions table |

---

## 7. Bloat check

The document is disciplined overall — it repeatedly says what it is *not* deciding, and the Deferred section carries real reasoning. Items to trim:

- **LOW — AD-1 is mostly Stack and Seed restated.** "Scaffold with the official Vite React-TypeScript template" duplicates the Stack table's scaffold line; the Stack table and Structural Seed already carry the decision. What survives the trim is the genuinely spine-worthy half — *no hand-rolled DOM construction of app UI, `strict` stays on* — which is one rule, not three bundled under a scaffold command.
- **LOW — AD-11's closing sentence is restated rationale.** *"this is a confirmed decision in `DESIGN.md`, not an omission"* argues with a hypothetical reader. The Deferred section already makes the same point about dark mode. One or the other.
- **LOW — the "Story-level detail" bullet under Deferred is a meta-statement, not a deferred decision.** It restates the spine's own inclusion test inside a list of concrete deferrals, diluting them.
- **LOW — the Structural Seed source tree lists nine components** (`MetadataRow.tsx`, `SectionHeading.tsx`, `ExifBlock.tsx`, …). Component decomposition is code-owned. Defensible as cold-start seed, but it is the section most likely to be wrong within a week and to be treated as binding anyway.
- **Not bloat, despite appearances:** the Conventions table. Naming, path form, raw-vs-formatted data, and absence representation are exactly the things two independently built units choose incompatibly. Keep it.

---

## 8. Mermaid diagrams

**Validity: PASS — verified, not assumed.** All four blocks were extracted and rendered with `@mermaid-js/mermaid-cli` 11.17.0; all four produce non-empty SVG (18.6 KB / 26.9 KB / 27.3 KB / 15.2 KB). The `classDef forbidden stroke-dasharray: 5 5` in diagram 1 parses and is applied (`stroke-dasharray:5 5 !important` present in output) despite the unquoted space — no parse hazard in this version.

**Conveys structure rather than decorating: partial.**

- **Diagram 1 (layer graph) — FINDING 7, LOW:** two problems. (a) The edge `LIB --> AD` points the wrong way relative to the layer table directly above it, which states that adapters (`src/lib/sources/`) may import from `src/lib/` — dependency runs adapter → core, as ports-and-adapters requires. The diagram asserts the reverse while its own caption node claims *"No arrow ever points back up."* (b) The diagram mixes edge semantics: `UI --> ST` is a read/subscribe relation, `LIB --> EX` is an import relation, `AD --> BR` is a call relation. A dependency diagram that renders three different relations as one arrow type cannot be used to check the rule it illustrates. The caption node is a floating text box — decoration standing in for the rule it restates.
- **Diagram 2 (structural seed) — useful.** It conveys the real containment (everything inside one browser tab, filesystem outside it) and the registry → handler → port path. It is the diagram that earns its place.
- **Diagram 3 (sequence) — useful, with one elision.** It correctly shows the one-way flow AD-6 mandates. The self-call `R->>R: FolderSource.getFile(node) → parse` hides rather than answers how the registry reaches the source (Finding 5); making that a call to a `FolderSource` participant would both fix the diagram and force the decision.
- **Diagram 4 (ER) — thin.** Five relationships, no attributes, and the caption concedes it shows "names and relationships only." `TREE_NODE ||--o{ TREE_NODE : children` and `APP_STATE ||--o| TREE_NODE` do carry ownership information not stated elsewhere, so it clears the bar — but only just.

---

## Findings summary

| # | Severity | Finding | Checklist item |
|---|---|---|---|
| 1 | **CRITICAL** | AD-2 fixes `TreeNode` shape but not content contract (ordering, empty subfolders, entry filtering, root name); `EXPERIENCE.md`'s empty-folder state is unreachable on the fallback path | 1, 2 |
| 2 | **HIGH** | Source of image pixel dimensions unfixed; both candidate routes conflict with AD-9's bans or the object-URL deferral, while `EXPERIENCE.md` requires dimensions with EXIF absent | 1, 5 |
| 3 | MEDIUM | `pickerStatus` named in AD-6 with no enumerated value domain; `EXPERIENCE.md` needs four distinguishable states | 6 |
| 4 | MEDIUM | Deep-detail result has no owner, no staleness rule, no pending state | 1, 6 |
| 5 | MEDIUM | Handler ↔ `FolderSource` wiring unfixed; a module singleton would satisfy every written rule while violating AD-6 | 1 |
| 6 | LOW/MED | Deferring the test *framework* (not just testing) leaves a shared choice open | 3 |
| 7 | LOW | Diagram 1: `LIB --> AD` contradicts the layer table; mixed edge semantics; caption node is decoration | 8 |
| 8 | LOW | Bloat: AD-1 restates Stack/Seed; AD-11's "confirmed decision, not an omission"; the "Story-level detail" meta-bullet; component-level source tree | 7 |
| 9 | LOW | AD-9's `[ADOPTED]` tag misplaced on the Binds line; AD-5's "async confined to pick and `getFile`" is inaccurate; AD-2 should name `usingFallback` |  2 |

## Checklist scorecard

| # | Item | Result |
|---|---|---|
| 1 | Fixes real divergence points, misses none | **FAIL** — Findings 1, 2, 4, 5 |
| 2 | Rules enforceable and prevent stated divergence | **PARTIAL** — enforceable throughout; AD-2 insufficient (Finding 1) |
| 3 | Nothing under Deferred permits divergence | **PARTIAL** — Finding 6 only |
| 4 | Named tech verified-current, nothing unversioned | **PASS** |
| 5 | Covers FR-1..FR-4 | **PASS** — with Finding 2 as a gap inside FR-4's implementation path |
| 6 | Every owned dimension decided/deferred/open; envelope not silent | **PARTIAL** — envelope decided (AD-12); Findings 3, 4 |
| 7 | Not bloated | **PASS (minor trims)** — Finding 8 |
| 8 | Diagrams valid, non-empty, structural | **PARTIAL** — all four render (verified); diagram 1 misleads, diagram 4 thin |
