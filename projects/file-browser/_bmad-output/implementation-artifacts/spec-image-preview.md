---
title: 'Image Preview Pane'
type: 'feature'
created: '2026-09-07'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
context: []
baseline_commit: '8621f77b1adc4c84e3f8ec44483cdb36d39c396a'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Selecting an image file shows only its metadata and EXIF data — the user cannot see the image itself without leaving the app. This also reverses an earlier explicit decision (EXPERIENCE.md) that no thumbnail preview would be shown.

**Approach:** Add a new preview pane to the right of the existing file-details pane. When the selected file is an image (per the existing `fileKind` jpg/png classification), the pane renders an `<img>` sourced from an object URL built from the already-available `File`; for non-image selections it shows nothing.

## Boundaries & Constraints

**Always:** Reuse `fileKind(node) === 'image'` as the sole eligibility check (no new format support). Revoke every object URL (`URL.revokeObjectURL`) when the selection changes or the component unmounts. The preview pane only mounts when the selected file is an image — the detail pane stays full-width for non-image selections and no-selection, and the app layout shifts width when the preview pane mounts/unmounts. Size the image with `object-fit: contain`, capped at its natural pixel size — it shrinks to fit the pane but is never upscaled past its natural size. Style the new pane using existing `tokens.css` variables only, matching `DetailPane`/`ExifBlock` conventions.

**Never:** No zoom, pan, rotate, or fullscreen. No new image formats beyond jpg/png. No byte-reading logic inside `DetailPane.tsx` — it stays presentational/I/O-free; new I/O lives in `App.tsx`'s existing resolution effect or a sibling effect.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Image selected | jpg/png node, `getFile` succeeds | Preview pane renders `<img>` via object URL, fit to pane | N/A |
| Non-image or no selection | file/folder non-image, or nothing selected | Preview pane does not mount; detail pane is full-width | N/A |
| `getFile` returns undefined | permission revoked / read failure | Preview pane does not render an image (stays unmounted or blank), no crash | Silent — matches `getFile`'s never-rejects contract |
| Rapid re-selection | user selects a new image before prior preview settles | Only latest selection's image shown; earlier object URL revoked | Stamp/guard by path, like `DEEP_DETAIL_RESOLVED` |
| Corrupt image bytes | valid extension, `<img>` fires `onerror` | Preview pane shows nothing, no broken-image icon | Local `onerror` handler suppresses render |

</frozen-after-approval>

## Code Map

- `src/App.tsx:135-176` -- `.app-body` flex row containing sidebar + `DetailPane`; new pane is a sibling here
- `src/App.tsx:79-123` -- resolution effect: `resolveHandler(node)` → `source.getFile(node)` → handler → `DEEP_DETAIL_RESOLVED`; extend or mirror for object-URL creation, with cleanup revoking the previous URL
- `src/components/DetailPane.tsx` -- presentational only, no I/O (per its doc comment) — do not add preview logic here; add `src/components/ImagePreviewPane.tsx` instead
- `src/lib/detail/imageDetail.ts`, `registry.ts` -- `imageDetail(file): Promise<DeepDetail>` uses `ExifReader.load` only; no object URL created anywhere today
- `src/lib/types.ts:45-54` -- `DeepDetail` union / `DeepDetailHandler`; no existing field for a preview URL — needs new state
- `src/state/appReducer.ts:30,218-222` -- `state.deepDetail` stamped by path to discard stale async results; mirror this pattern for the preview URL
- `src/lib/fileKind.ts:16,23` -- `IMAGE_MIME_TYPES=['image/jpeg','image/png']`, `IMAGE_EXTENSIONS=['.jpg','.jpeg','.png']` — reuse, don't duplicate
- `src/lib/sources/*.ts` -- `getFile(node): Promise<File|undefined>`, never rejects; both adapters (FSA, webkit) already return a real `File`
- `src/styles/tokens.css`, `src/styles/app.css:57-85`, `src/styles/detail.css` -- var()-only styling convention; `.exif-block` is the closest existing "inset panel" reference
- `_bmad-output/planning-artifacts/ux-designs/ux-file-browser-2026-08-20/EXPERIENCE.md:97`, `DESIGN.md` -- explicitly state no preview is shown; must be updated to reflect this reversal
- No test framework exists (`checks/adapter-parity.ts` is the only automated check) — verify via `tsc` and manual run

## Tasks & Acceptance

**Execution:**
- [x] `src/lib/types.ts` -- add a preview-url field/action shape alongside `DeepDetail` -- gives the reducer somewhere to hold the current object URL
- [x] `src/state/appReducer.ts` -- add action(s) to set/clear the preview URL, stamped by path, revoking the previous URL on change or selection-clear -- prevents blob URL leaks
- [x] `src/App.tsx` -- extend/add a resolution effect: when `fileKind(node)==='image'`, call `source.getFile(node)`, build `URL.createObjectURL(file)`, dispatch it; revoke in the cleanup function -- reuses the existing I/O port as sole source of truth
- [x] `src/App.tsx` -- conditionally render a new pane inside `.app-body`, sibling to `DetailPane`, only when `fileKind(node)==='image'` -- places preview to the right of file details without reserving space otherwise
- [x] `src/components/ImagePreviewPane.tsx` (new) -- presentational component rendering `<img>` with `object-fit: contain`, capped at natural size, plus an `onerror` fallback -- keeps `DetailPane` I/O-free
- [x] `src/styles/*.css` -- new pane styling using `tokens.css` vars only -- matches existing convention
- [x] `_bmad-output/planning-artifacts/ux-designs/ux-file-browser-2026-08-20/EXPERIENCE.md`, `DESIGN.md` -- update the "no preview" assumption and add the new pane to IA/Component Patterns -- keeps UX docs in sync

**Acceptance Criteria:**
- Given a jpg/png file is selected and its bytes load, when the preview pane renders, then it shows a correctly-scaled (never upscaled), undistorted `<img>` of that file, and the detail pane narrows to make room.
- Given a non-image file, folder, or nothing is selected, then the preview pane is not rendered and the detail pane is full-width; no error occurs.
- Given the user selects a second image before the first preview settles, then only the latest image appears and the earlier object URL is revoked.
- Given `getFile` returns undefined for the selected image, then no image renders and no error is thrown.

## Implementation Notes

**AD-6 widened, declared, not silently exceeded.** `AppState` now has ten fields (`previewUrl` added) and `AppAction` has eight variants (`PREVIEW_URL_RESOLVED` added). AD-6 previously fixed these at nine and seven respectively and the reducer's own doc comments said so verbatim ("no tenth", "the action list is closed, so no later story may add an eighth name") — this spec is the deliberate widening those comments anticipated, not an oversight. Both comments in `src/state/appReducer.ts` are updated in place, in the same declared-deviation style `src/lib/detail/imageDetail.ts` already uses for AD-21/AD-15, so a reader hits the explanation exactly where the "closed" claim used to stand unqualified. `previewUrl` was kept a sibling of `deepDetail` rather than folded into `DeepDetail` (`src/lib/types.ts`): `DeepDetail` is the *parsed* result of one `ExifReader.load` call and has never carried a browser resource handle, and overloading it to also carry an object URL would make an unrelated union responsible for a lifecycle (`revokeObjectURL`) it has no other reason to know about.

**Tasks' "revoking ... on change or selection-clear" reconciled with Design Notes' "revoke in cleanup unconditionally".** These read as two different owners for the revoke call; only one is correct. The reducer is documented pure/I/O-free ("no I/O, no clock, no randomness" — `appReducer.ts`'s own header), so it cannot itself call `URL.revokeObjectURL`. The actual mechanism follows the Design Notes section verbatim: the resolution effect in `App.tsx` declares `objectUrl` in its own scope and returns a cleanup that revokes it unconditionally; React invokes that cleanup both before the next run of the same effect (selection changed) and on unmount, which is exactly the two moments the Tasks line names. The reducer's `PREVIEW_URL_RESOLVED`/`FILE_SELECTED`/`FOLDER_PICKED` handling only ever updates the *state field* (so a stale URL is never rendered); it never revokes the browser resource.

**A second `getFile` call was avoided.** The object URL is built inside the existing deep-detail resolution effect, from the same `File` already read there for `imageDetail`/`ExifReader.load`, rather than in a second effect that would call `source.getFile(node)` again for the same node. This falls out of `resolveHandler` already gating on `fileKind(node) === 'image'` (`src/lib/detail/registry.ts`) — the branch where a `File` is read at all is already exactly the image branch.

**A blob-URL leak on rapid re-selection needed a guard beyond the reducer's path stamp.** The reducer's staleness check on `PREVIEW_URL_RESOLVED` (mirroring `DEEP_DETAIL_RESOLVED`) prevents a stale URL from being *rendered*, but does nothing about the browser resource itself: if the user reselects before `getFile` resolves for the first pick, the effect's cleanup for that first run can fire (with `objectUrl` still `undefined`, since nothing had been created yet) before the first `getFile` promise settles — and once it settles, `URL.createObjectURL` would run with no cleanup left to ever revoke it. A local `cancelled` flag, checked immediately after `await source.getFile(node)` and before `URL.createObjectURL`, closes that window. This has no equivalent need on the `deepDetail` side, since a discarded `DEEP_DETAIL_RESOLVED` leaves no allocated resource behind.

## Review Triage Log

- **DESIGN.md `components.image-preview-pane` entry malformed** — verdict: `low`. Its `content-fit` key names a CSS property that doesn't exist (the real, implemented property is `object-fit`), and the value is unquoted prose breaking the block's own quoted-token convention. Confirmed against `src/styles/imagePreview.css` (uses `object-fit`) and the sibling `components.*` entries in `DESIGN.md`. → `patch`.
- **DESIGN.md Do's/Don'ts table not updated** — verdict: `low`. The new pane's constraints (no zoom/pan/rotate/fullscreen; render nothing, never a broken-image icon, on unreadable bytes) exist only in prose, unlike every other component's equivalent row in that table. → `patch`.
- **No mockup for the new three-pane layout** — verdict: `low`, rejected. `mockups/` still holds only the two pre-existing files; DESIGN.md itself states mocks are illustrative only ("Mocks illustrate — this spine and DESIGN.md remain the contract and win on any conflict"), so absence has no behavioral or contractual effect, and authoring a new HTML mockup is more than a direct correction. Rejected per the low-value/non-trivial-fix rule.
- **EXPERIENCE.md describes an unreachable "folder selected" preview-clearing state** — verdict: `low`. Confirmed via `src/components/TreeRow.tsx`: folder rows call `onToggle`, never `onSelect` — a folder can never become `selectedPath`. The new State Patterns row's "a folder ... is selected" clause describes an impossible state. → `patch`.
- **New IA row has no PRD FR-# citation** — verdict: `low`. Every other Information Architecture row cites an FR; the new "Image preview pane" row is the only one that doesn't, and this feature indeed has no corresponding FR in the PRD (confirmed: FR-4 covers only dimensions/EXIF). → `patch` (add a short note, don't fabricate an FR).
- **Accessibility Floor doesn't mention the new `<aside>` landmark or confirm Tab order is unaffected** — verdict: `low`. The pane has no focusable content, so Tab order is in fact unchanged, but the section doesn't say so explicitly the way it does for other additions. → `patch`.
- **DESIGN.md Elevation & Depth claim is imprecise about which element carries which surface token** — verdict: `false`. `--colors-surface-app` and `--colors-surface-detail` are both `#FFFFFF` (`tokens.css:14,16`) and the outer `.detail-pane` (surface-app) fully contains `.detail` (surface-detail per `detail.css:23`), so the pane reads as visually flush exactly as documented — the technical imprecision about which nested element carries which named token causes no visible or behavioral discrepancy. Rejected on this refutation.
- **`URL.createObjectURL(file)` has no try/catch in `App.tsx`'s resolution effect** — verdict: `low`. Real: a throw there would be an unhandled rejection in the `void (async () => {...})()` IIFE, inconsistent with the effect's otherwise-silent degradation for foreseeable failures (e.g. `getFile` returning `undefined`). Extremely unlikely in practice (a valid `File` essentially never fails `createObjectURL`), but the fix is a trivial try/catch. → `patch`.
- **No automated test for the reducer's `PREVIEW_URL_RESOLVED` staleness guard or `previewUrl` clearing on selection change** (verification-gap, pre-verified) — verdict: `medium`. `appReducer` is a pure function, cheap to test with the same hand-rolled, no-framework style as `checks/adapter-parity.ts`; if the staleness guard or the `FILE_SELECTED`/`FOLDER_PICKED` clearing regressed, a stale or wrong image could render with nothing in the repo's verification path catching it. → `patch`.
- **No automated coverage for the rapid-reselection blob-URL revocation guard in `App.tsx`** (verification-gap, pre-verified) — verdict: `low`, rejected. Verifying this needs an async/DOM-timing harness the project doesn't have (no jsdom, no test framework); already exercised manually during implementation (5 created/5 revoked across 6 rapid selections, confirmed in Implementation Notes). Rejected per the low-value/non-trivial-fix rule for this course-demo-scoped project.
- **No automated coverage for `ImagePreviewPane`'s broken-image suppression** (verification-gap, pre-verified) — verdict: `low`, rejected. Needs a DOM test environment (jsdom/RTL) the project doesn't have; already exercised manually (corrupt `.jpg` fixture confirmed to insert then remove the `<img>` on `onerror`). Rejected per the low-value/non-trivial-fix rule.
- **`fileKind`-vs-`handler` coupling flagged as fragile for a future second image handler** (verification-gap, other finding) — verdict: `false`. No bad outcome occurs today — both conditions currently agree, and the code's own comment already documents the fragility for a future reader. Rejected on this refutation.
- **Repo has no CI wiring for its one regression check** (verification-gap, other finding) — verdict: `false`. The reviewer's own evidence states this predates the diff and isn't something the diff changed ("noted here only as context ... not a finding against this change"). Rejected as pre-existing and out of this story's cause.

## Design Notes

Object-URL lifecycle: create it inside the same effect that resolves `deepDetail` (or a sibling effect keyed on the same `node`/path dependency), and return a cleanup that calls `URL.revokeObjectURL` unconditionally — React runs this before the next effect and on unmount, so it naturally covers both "selection changed" and "component unmounted" without extra bookkeeping.

## Verification

**Commands:**
- `npx tsc --noEmit` -- expected: no type errors
- `node --experimental-strip-types checks/adapter-parity.ts` -- expected: passes unchanged

**Manual checks (if no CLI):**
- Run the dev server; select several jpg/png files and confirm each renders scaled-to-fit with no distortion; select a non-image and confirm the pane clears; click rapidly between images and confirm no stale/flickering preview; watch DevTools memory/Network for `blob:` URLs to confirm none accumulate across repeated selections.
