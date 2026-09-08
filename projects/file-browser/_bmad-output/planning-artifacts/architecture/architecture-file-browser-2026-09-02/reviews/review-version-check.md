# Review — Version & Reality Check

**Artifact:** `ARCHITECTURE-SPINE.md` (File Browser, architecture-file-browser-2026-09-02)
**Lens:** Verify every committed decision was web-researched or reality-checked rather than asserted from training data — current library/framework versions, that each named technology still exists and fits, and (greenfield) the live defaults of the starter it leans on.
**Date of review:** 2026-09-05
**Project state:** greenfield — no source, no `package.json`, no git repo. Nothing to reality-check *against the project*; everything had to be checked against the live web.

---

## Verdict

**Largely verified — the version pinning holds up.** Every one of the six versions in the Stack table matches the current npm `latest` today, the scaffold command is still the documented one, the browser-API fallback the whole port/adapter design exists for is still genuinely required, and `exifreader` is actively maintained (published *today*). Two real problems: **the pinned TypeScript version does not match what the starter actually installs**, and **the mechanism for image pixel dimensions is never named and cannot be `exifreader` alone**. Several smaller items were asserted without evidence in the document.

---

## Method

All checks made live on 2026-09-05 against:

- `https://registry.npmjs.org/<pkg>/latest` (authoritative `latest` dist-tag + manifest fields)
- `https://vite.dev/guide/` (scaffold command, template list, Node requirement)
- `https://raw.githubusercontent.com/vitejs/vite/main/packages/create-vite/template-react-ts/` (the starter's *actual* `package.json` and `tsconfig.app.json`)
- MDN (`showDirectoryPicker`, `HTMLInputElement.webkitdirectory`), caniuse `native-filesystem-api`, `api.webstatus.dev/v1/features/file-system-access`
- ExifReader `README.md` + `CHANGELOG.md` on `main`
- Node.js release status (`nodejs.org/en/about/previous-releases`, cross-checked against `nodejs/Release/schedule.json`)
- Chromium/spec behavior of `showDirectoryPicker` on opaque origins

Nothing was run or installed — no `npm create vite`, no browser test. Every claim below is either a quoted manifest/doc value or is labelled as inference.

---

## 1. Stack table — every pinned version

| Spine pins | npm `latest` on 2026-09-05 | Verdict |
| --- | --- | --- |
| Vite `8.2.2` | `8.2.2` | ✅ exact |
| React / React DOM `19.2.8` | `19.2.8` / `19.2.8` | ✅ exact |
| TypeScript `7.0.2` | `7.0.2` | ✅ exact as *latest*, ⚠️ but see §2 |
| `@vitejs/plugin-react` `6.1.1` | `6.1.1` | ✅ exact |
| `exifreader` `4.44.1` | `4.44.1` | ✅ exact |
| Node.js `≥ 20.19 (or ≥ 22.12)` | Vite 8.2.2 `engines.node` = `^20.19.0 \|\| >=22.12.0` | ✅ transcribed correctly from the real manifest; ⚠️ but see §6 |

**Conclusion:** the Stack table was not asserted from training data. Six-for-six exact matches against live `latest` — including a patch-level match on a package that shipped *the same day* — is not something a model produces from memory. This part of the spine was researched.

### Peer-dependency compatibility (checked, no conflicts)

- `react-dom@19.2.8` → `peerDependencies: { react: "^19.2.8" }` → satisfied exactly.
- `@vitejs/plugin-react@6.1.1` → `peerDependencies: { vite: "^8.0.0", oxc-transform-react: "^0.145.0", @rolldown/plugin-babel: "^0.1.7 || ^0.2.0", babel-plugin-react-compiler: "^1.0.0" }`, with `peerDependenciesMeta` marking the last three **optional**. Vite `8.2.2` satisfies `^8.0.0`; the three optional peers are correctly *absent* from the official template, so `npm install` produces no unmet-peer warnings. ✅
- `@vitejs/plugin-react@6.1.1` `engines.node` = `^20.19.0 || >=22.12.0` — identical to Vite's, so the spine's single Node statement covers both. ✅
- `@types/react@19.2.18` declares `typeScriptVersion: "5.6"` (minimum) — no upper bound, so TypeScript 7 is not excluded. ✅
- `typescript@7.0.2` `engines.node` = `>=16.20.0` — no conflict. ✅

No peer-dependency or Node-version incompatibility found among the pinned versions.

---

## 2. 🔴 HIGH — The pinned TypeScript version contradicts the live starter

The spine's AD-1 says "Scaffold with the official Vite React-TypeScript template," and the Stack table pins **TypeScript 7.0.2**.

The `react-ts` template's `package.json` on `vitejs/vite@main` today is (note: this is the template source on `main`, not the tarball that `npm create vite@latest` unpacks — the published `create-vite` package was not opened; a *lagging* published template would pin TypeScript older than 6.0.2, widening rather than closing the gap, so the finding holds either way):

```json
{
  "scripts": { "dev": "vite", "build": "tsc -b && vite build", "lint": "oxlint", "preview": "vite preview" },
  "dependencies": { "react": "^19.2.8", "react-dom": "^19.2.8" },
  "devDependencies": {
    "@types/node": "^24.13.3",
    "@types/react": "^19.2.18",
    "@types/react-dom": "^19.2.5",
    "@vitejs/plugin-react": "^6.1.1",
    "oxlint": "^1.80.0",
    "typescript": "~6.0.2",
    "vite": "^8.2.2"
  }
}
```

Every other pin matches the starter exactly. **TypeScript does not.** The starter installs `~6.0.2` — a tilde range, so it will *never* resolve to 7.x. Following AD-1 (scaffold from the template) and following the Stack table (TypeScript 7.0.2) are two different actions, and the spine does not say which wins or that they differ.

This reads like "TypeScript = whatever npm says is latest" rather than "TypeScript = what this starter ships." That is exactly the failure mode this lens exists to catch: the version number is *current*, but it was never reality-checked against the starter the architecture leans on.

TypeScript 7.0 is real and GA (the Go-native "Corsa" port, shipped in the regular `typescript` package under the standard `tsc` entry point), so the pin is not fictional — but it is an *upgrade off the starter baseline*, undertaken silently. TS 7 removes `target: "es5"`, `module: "amd"/"umd"/"systemjs"/"none"`, and `moduleResolution: "node10"`, and force-enables `strict` when unset. I checked the starter's `tsconfig.app.json`: `target: "es2023"`, `module: "esnext"`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, `noEmit: true`, `strict` on — **none of the removed options are used**, so a TS 7 bump would most likely work. But "most likely" is a claim the spine should have made explicitly, not skipped.

**Recommendation:** either (a) drop the pin to `~6.0.2` to match the starter, or (b) keep 7.0.2 and add one sentence recording that this is a deliberate post-scaffold upgrade from the template's `~6.0.2`, that the template `tsconfig` uses no TS 7-removed options, and that `tsc -b` remains the build gate. Also note TS 7's programmatic compiler API is not stable until 7.1 — irrelevant here (nothing in the source tree consumes it), which is worth stating so a builder doesn't reach for it.

---

## 3. 🟡 MEDIUM — Image pixel dimensions have no named mechanism, and `exifreader` cannot supply them for all image types

AD-7 requires `{ status: 'ok', dimensions, exif }`; AD-8 calls the image handler "dimensions + EXIF"; AD-9 says "Parsing runs on the main thread via `exifreader`; no Web Worker, no `OffscreenCanvas`"; the source tree comments `imageDetail.ts # dimensions + exifreader`. Read together, the spine implies **ExifReader supplies the dimensions**. It never says so outright, and it never names an alternative.

ExifReader's own README support table (fetched from `main` today) is:

| File type | Exif | IPTC | XMP | ICC | Thumbnail | **Image details** |
| --- | --- | --- | --- | --- | --- | --- |
| JPEG | yes | yes | yes | yes | yes | **yes** |
| JPEG XL | yes | no | yes | no | ? | **yes** |
| TIFF | yes | yes | yes | yes | N/A | **N/A** |
| PNG | yes | yes | yes | yes | no | **yes** |
| HEIC/HEIF | yes | no | yes | yes | yes | **no** |
| AVIF | yes | no | yes | yes | yes | **no** |
| WebP | yes | no | yes | yes | yes | **yes** |
| GIF | N/A | N/A | N/A | N/A | N/A | **yes** |

"Image details = image width, height, etc. read from image header."

So: **HEIC/HEIF, AVIF and TIFF yield no image dimensions from ExifReader**, and formats absent from the table entirely (BMP, ICO, SVG) yield nothing at all. HEIC is the default camera format on iOS and AVIF is now common on the web — a demo folder of photos is a *likely* place to hit this, not an exotic one. Under AD-7 as written, such a file must still resolve `'ok'` (EXIF parsed fine) yet has no `dimensions` to put in it, which the union does not model.

Additionally, EXIF-derived dimensions are advisory: the README warns composite/derived values "may have values that are very off if e.g. the image has been resized," and EXIF `Orientation` can mean the stored width/height are transposed relative to what the browser renders.

**Recommendation — both halves, not either/or.** (a) Name the mechanism: `createImageBitmap(file)` (or an `Image` + object URL) gives true decoded pixel dimensions and is main-thread-legal; it does not conflict with AD-9, which forbids workers and `OffscreenCanvas`, not `createImageBitmap` — but the spine must say so, because a builder reading AD-9 may reasonably think all image-decoding APIs are off the table. **And** (b) make `dimensions` optional in the `'ok'` variant anyway, because `createImageBitmap` only works for formats the browser itself decodes: Chrome does not decode HEIC, and no major browser decodes TIFF. So the two dead zones ExifReader's table exposes remain dead zones under (a) alone — dimensions and EXIF are two independent reads that fail independently, and the union has to model that. This also interacts with the deferred "no thumbnail previews" decision: `createImageBitmap` needs an explicit `.close()`, and the `Image`-element route needs `URL.revokeObjectURL` — the exact object-URL lifecycle the spine says it wants to avoid. `createImageBitmap` + `.close()` is the cheaper of the two.

---

## 4. ✅ VERIFIED — The FSA fallback is *not* dead weight; the spine's assumption still holds

This was the highest-stakes question in the brief (if all major browsers now supported `showDirectoryPicker`, AD-2/AD-3 and half the source tree would be dead weight). They do not.

- **MDN `Window.showDirectoryPicker`** — flagged **Experimental**, **Limited availability** ("not Baseline because it does not work in some of the most widely-used browsers"), **Secure context required**.
- **webstatus.dev `file-system-access`** — baseline status `limited`; implementations: **Chrome 86 (2020-10-20), Edge 86 (2020-10-09), Chrome Android 132 (2025-01-14)**. No Firefox entry. No Safari entry.
- **caniuse `native-filesystem-api`** — global usage **30.85%**. Chrome/Edge 105+ supported. **Firefox: not supported through 158. Safari: not supported through TP. iOS Safari: not supported through 26.6.**
- Safari 26 did add File System *WritableStream* support, but that is the **Origin Private File System** (sandboxed, since Safari 15.2) — `showOpenFilePicker` / `showSaveFilePicker` / `showDirectoryPicker` remain unimplemented on macOS, iPadOS and iOS.

**Verdict: AD-2, AD-3 and `webkitSource.ts` are load-bearing, not legacy.** The spine's premise is accurate as of today. Worth recording the evidence *in the spine* though — right now the fallback's necessity is asserted, and a future reader has no way to know whether it was checked in 2026 or assumed from an older mental model.

### `<input webkitdirectory>` — real, current, and now actually standard

MDN: **Baseline 2025 — Newly available; since August 2025 this works across the latest devices and browser versions**, specified in the **File and Directory Entries API** (`wicg.github.io/entries-api`). Despite the vendor-prefixed name it is no longer non-standard. Chrome, Edge, Firefox, Safari and iOS Safari all support it.

Minor documentation nit: the spine treats `webkitdirectory` purely as the degraded path. It is in fact the *more broadly supported* of the two APIs (Baseline vs. 30.85% usage). That does not change the design — FSA gives handles and a real directory grant, which the fallback cannot — but the spine's framing invites a builder to under-test the path that most non-Chrome users will actually take, which is precisely what AD-2's "Prevents" clause warns about. Open Item 2 already gestures at this; consider promoting it.

---

## 5. ✅ VERIFIED — Scaffold command and template name unchanged

`https://vite.dev/guide/` today:

- `npm create vite@latest`
- `# npm 7+, extra double-dash is needed:` → `npm create vite@latest my-vue-app -- --template vue`
- Template list includes **`react-ts`**, and also **`react-compiler`** and **`react-compiler-ts`**.
- Stated requirement: **"Node.js version 20.19+, 22.12+."**

So `npm create vite@latest file-browser -- --template react-ts` is exactly right, the `--` note is right, and the spine's parenthetical that "the `react-compiler-ts` template also exists — **not** used here" is a correct, current observation, not a stale memory. The `template-react-ts/` directory exists on `main` (confirmed by fetching files from it). The spine's own "(verified current on vite.dev, 2026-09-05)" annotation is truthful — good practice, and the only place in the document where a verification date is recorded. **It should be the pattern for the Stack table too.**

---

## 6. 🟡 MEDIUM-LOW — Node 20.19 is past end-of-life

The spine offers "≥ 20.19 (or ≥ 22.12)" as the toolchain floor. That is a correct transcription of Vite 8's `engines`, but Vite's floor is not a recommendation — it is the oldest thing Vite tolerates.

Per `nodejs.org/en/about/previous-releases`, **Node 20 (Iron) is listed End-of-Life**, Node 22 (Jod) is LTS, and **Node 24 (Krypton) is the current Active LTS line** — and the page states plainly that "production applications should only use Active LTS or Maintenance LTS releases." Naming an EOL runtime first, with no note, is the kind of number that came from "what Vite's manifest says" rather than "what a developer should install this month." (The exact Node 20 EOL date is not asserted here — `nodejs/Release/schedule.json` and the previous-releases page render it inconsistently; the EOL *status* is unambiguous on both.)

**Recommendation:** state the floor as Vite's constraint *and* name Node 24 LTS as the target, e.g. "requires Node ^20.19 || >=22.12 (Vite 8's floor); build and demo on Node 24 Active LTS — Node 20 is end-of-life."

---

## 7. 🟡 MEDIUM-LOW — Origin requirements of `showDirectoryPicker` vs. the deferred hosting decision

Two documented constraints on `showDirectoryPicker()`:

- MDN: **secure context only**.
- The spec/MDN behavior for opaque origins: **"If the environment's origin is an opaque origin, `showDirectoryPicker()` returns a promise rejected with a `SecurityError` `DOMException`."** A `file://` page has an opaque origin. (It also requires **transient user activation** — fine here, since the picker is behind a button.)

The spine defers hosting entirely ("Where the built files eventually sit is a demo-day logistics choice with no architectural consequence") and AD-12 fixes the output as "static files." Those combine badly: opening `dist/index.html` straight off the disk — the most natural thing to do with a static bundle and no server — is precisely the opaque-origin case.

The failure mode is worse than degradation, and this is the architectural part. `pickFolder.ts` does capability detection to choose an adapter (source tree: "capability detection → returns the right adapter"). On a `file://` page in Chrome, `showDirectoryPicker` **is present on `window`** — so capability detection selects the FSA adapter, and the call then *rejects with `SecurityError`*. Under the spine's own Errors convention that surfaces as `pickerStatus: 'denied'` and the inline destructive-colored message, **not** as a fall-through to `webkitSource.ts`. The fallback badge never appears; the demo just says permission denied.

I did not empirically test Chrome on `file://`; the mechanism above is the documented opaque-origin rule, not an observation. That is exactly why it belongs in the spine as something to confirm rather than assume.

**Fix (two sentences):** record that FSA requires a secure, non-opaque origin, so the demo runs via `vite dev` / `vite preview` (localhost) or HTTPS — never `file://`; and decide whether `pickFolder` treats a `SecurityError` from `showDirectoryPicker` as "fall back to `webkitdirectory`" or as `pickerStatus: 'denied'`. Right now the spine answers neither, and AD-2's "which adapter is active is observable in exactly one place" quietly assumes selection can't fail after the fact.

---

## 8. 🔵 LOW — Starter defaults the spine's Stack table omits

The Stack table lists six things. The starter installs four more that a builder will find in `package.json` and must have an opinion about:

- `oxlint@^1.80.0` with `"lint": "oxlint"` — **the template's linter is now oxlint, not ESLint.** The spine's Consistency Conventions section says nothing about linting. A builder who assumes the historical ESLint default may replace it, or add ESLint alongside it, producing exactly the kind of divergence the spine exists to prevent.
- `@types/react@^19.2.18`, `@types/react-dom@^19.2.5`, `@types/node@^24.13.3` — unremarkable, but note `@types/node` at v24 is a further signal that Node 24 is the assumed runtime (§6).
- `"build": "tsc -b && vite build"` — type errors fail the build. Worth stating, since AD-1 commits to `strict` staying on and this is the mechanism that enforces it.

Also missing from the source tree: the starter emits `tsconfig.json` + `tsconfig.app.json` + `tsconfig.node.json` (a solution-style project-references setup), while the spine's source tree shows a single flat `tsconfig.json`. Minor, but it means the drawn tree does not match what `npm create vite` actually produces — a builder will either delete files the spine didn't anticipate or wonder if the diagram is authoritative.

---

## 9. ✅ VERIFIED — `exifreader` is the right pick and is actively maintained

- npm `latest` = **4.44.1**, matching the pin exactly.
- CHANGELOG on `main`: **4.44.1 — 2026-09-05** (today), 4.44.0 — 2026-08-21, 4.43.0 — 2026-08-16, 4.42.0 — 2026-08-05, 4.41.4 — 2026-08-05, 4.41.3 — 2026-07-18. Six releases in under two months.
- Maintainer statement in the README: "I've been maintaining this package since 2012 and I have no plans to stop doing that anytime soon."
- Repo `github.com/mattiasw/ExifReader`, description "Library that parses Exif metadata in images."

Actively maintained by a wide margin, and it covers Exif/IPTC/XMP/ICC across JPEG, TIFF, PNG, HEIC, AVIF, WebP and JPEG XL — a superset of what FR-4 needs for the *tag* half of the job. The pick is sound. The only caveat is the dimensions half (§3), which is a spine-completeness problem, not a library problem.

One implementation note the spine may want: ExifReader supports tree-shakeable custom builds, and `expanded: true` changes the output shape (grouping into `exif` / `file` / `iptc` / `xmp` / `icc`). AD-7's `exif` field is described as "an empty `exif` map" — which shape is meant (flat vs. expanded, and whether the `file` group is included) is a two-builder divergence risk of exactly the kind this spine exists to close. Not a currency issue; flagging because it sits on the same decision.

---

## Summary of findings

| # | Severity | Finding |
| --- | --- | --- |
| 2 | **HIGH** | TypeScript pinned at `7.0.2` while the live `react-ts` starter ships `typescript: ~6.0.2` — AD-1 ("scaffold from the template") and the Stack table give conflicting instructions, and the deviation is unrecorded. |
| 3 | **MEDIUM** | Image pixel dimensions have no named mechanism; `exifreader` cannot supply them for HEIC/HEIF, AVIF or TIFF, so AD-7's `'ok'` variant can be unsatisfiable — needs `createImageBitmap` named explicitly (with AD-9 clarified to permit it) **and** `dimensions` made optional, since `createImageBitmap` doesn't cover HEIC/TIFF either. |
| 6 | MEDIUM-LOW | Node floor of 20.19 names a runtime nodejs.org lists as End-of-Life; Node 24 is the current Active LTS. |
| 7 | MEDIUM-LOW | `showDirectoryPicker` rejects with `SecurityError` on an opaque origin, so a `file://` demo of the static bundle fails *as a permission error*, not as a graceful fall back to `webkitdirectory` — an unrecorded consequence of deferring hosting, and an unanswered question about what `pickFolder` does with a post-selection failure. |
| 8 | LOW | Stack table omits live starter defaults: `oxlint` (no longer ESLint), the three `@types` packages, `tsc -b && vite build`, and the three-file `tsconfig` split the source tree doesn't show. |
| 9 | LOW | `expanded: true` vs. flat ExifReader output shape is unspecified, though AD-7 depends on the `exif` map's shape. |

**Confirmed sound (no action needed):** all six Stack versions match live npm `latest`; no peer-dependency or Node-version conflict among them (React 19.2.8 / `@vitejs/plugin-react` 6.1.1 / Vite 8.2.2 / TypeScript 7.0.2 all mutually satisfiable, with the plugin's three non-Vite peers optional); the `npm create vite@latest ... -- --template react-ts` scaffold and its `--` note are current; `react-compiler-ts` does exist and skipping it is a defensible call; `showDirectoryPicker` is real, current, and still Chromium-only, so the two-adapter design is load-bearing; `<input webkitdirectory>` is real and, since August 2025, Baseline-standard; `exifreader` is the right library and shipped a release today.

**Meta-observation.** The Stack table was clearly researched — six exact `latest` matches including a same-day patch release is not recall. But only the scaffold line carries a verification date. Adding "verified on npm 2026-09-05" to the Stack table, and citing the caniuse/webstatus numbers next to AD-2, would turn "these were checked" from an inference a reviewer has to make into a fact the document states — and would tell the *next* reader when the pins go stale.
