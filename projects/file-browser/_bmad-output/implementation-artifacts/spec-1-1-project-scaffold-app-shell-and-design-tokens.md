---
title: 'Story 1.1: Project scaffold, app shell, and design tokens'
type: 'feature'
created: '2026-09-05'
status: 'done'
baseline_revision: 'f6c636f7720e196fbeeafaec4c9e84610fb7f2c1'
review_loop_iteration: 0
followup_review_recommended: true
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/ux-designs/ux-file-browser-2026-08-20/DESIGN.md'
warnings: [oversized]
deferred:
  - summary: >-
      No focus-outline primitive exists, and the spec's literal-ban carve-out leaves
      the design contract's 2px outline width and offset nowhere legal to live.
    evidence: |-
      DESIGN.md defines the recipe only under components.focus-outline (color
      {colors.focus-ring}, width 2px, offset 2px), and AD-11 forbids transcribing
      components.* as tokens. This story's shell has zero focusable elements, so
      nothing is broken today, but --colors-focus-ring is unconsumed and Stories
      1.5-1.7 each need the primitive to meet the epic's "focus indicator that is
      never suppressed" floor. Whoever builds the picker button first must decide
      whether the 2px/offset literals are permitted in app.css or whether a
      --components-focus-outline-* pair is the exception AD-11 tolerates.
    location: >-
      src/styles/app.css
    severity: medium
  - summary: >-
      sprint-status.yaml still records this story as backlog.
    evidence: |-
      _bmad-output/implementation-artifacts/sprint-status.yaml lists
      1-1-project-scaffold-app-shell-and-design-tokens: backlog while the code is
      committed. That file is the orchestrator's tracking artifact, not this
      story's output, and build-auto is explicitly barred from writing the
      caller's orchestration fields.
    location: >-
      _bmad-output/implementation-artifacts/sprint-status.yaml
    severity: low
  - summary: >-
      DESIGN.md contradicts itself on the disclosure triangle's expanded color.
    evidence: |-
      The Colors prose reserves Selection Blue for "focus rings and the disclosure
      triangle's expanded state", while components.disclosure-triangle declares
      color {colors.text-secondary} with rotate-expanded 90deg and no expanded
      color. epic-1-context.md follows the token block ("rotates on expand without
      changing color") without recording the conflict. Pre-existing in a planning
      artifact; Story 1.6 will hit it and needs a recorded decision.
    location: >-
      _bmad-output/planning-artifacts/ux-designs/ux-file-browser-2026-08-20/DESIGN.md
    severity: low
---

<intent-contract>

## Intent

**Problem:** The repository holds only BMAD planning artifacts — there is no application. Every remaining story in Epics 1 and 2 assumes a running Vite + React + TypeScript app with a fixed dependency set, a fixed directory layout, a transcribed design-token layer, and a two-pane shell; without them each story would invent its own.

**Approach:** Scaffold the official Vite `react-ts` template at the repository root, pin the architecture's exact dependency versions, strip the template's demo content, create the layered directory skeleton with its dependency-direction rule recorded in-tree, transcribe `DESIGN.md`'s four primitive token blocks into `src/styles/tokens.css`, and render a toolbar region above an independently-scrolling two-pane split whose panes both show the cold-open `EmptyState`.

## Boundaries & Constraints

**Always:**
- The repository root **is** the app root — `index.html`, `package.json`, `vite.config.ts`, `tsconfig*.json`, and `src/` sit directly in `/Users/netanele/Desktop/file-browser`, matching the architecture's source tree. `_bmad/`, `_bmad-output/`, `.claude/`, and `.git/` are preserved untouched.
- Exact version pins (no `^`): `vite` `8.2.2`, `react` `19.2.8`, `react-dom` `19.2.8`, `@vitejs/plugin-react` `6.1.1`, `exifreader` `4.44.1`. TypeScript stays at the template's `~6.0.2` string, verbatim.
- TypeScript `strict` is enabled in the configs that actually compile (`tsconfig.app.json`, `tsconfig.node.json`) — the template ships none.
- Token names are `--{block}-{key}` from `DESIGN.md`'s `colors`, `typography`, `spacing`, `rounded` blocks only. Aliases emit `var()` references, never flattened literals.
- All component styling lives in `src/styles/app.css` and reads `var(--token)` — no hex, px dimension, or font stack literal in any component or in `app.css`. (Hairline `1px` borders, `0`, and `100%`/`1fr`-class layout keywords are structural, not design values, and are permitted.)
- Layout is one fixed desktop layout: full-width toolbar region above a `--spacing-sidebar-width` sidebar on `--colors-surface-sidebar` and a fluid detail pane on `--colors-surface-app`, split by a single hairline border, each pane scrolling independently.

**Never:**
- No dark mode: no `prefers-color-scheme` block, no `color-scheme` declaration, no dark token pairs.
- No HTTP client, router, state library, CSS framework, or UI component library in `package.json`.
- No `fetch` / `XMLHttpRequest` / `WebSocket`, no `localStorage` / `sessionStorage` / `IndexedDB`, no `import.meta.env` read other than Vite's `DEV` / `PROD`, anywhere under `src/`.
- No `box-shadow` anywhere. No responsive breakpoints, no `@media` query of any kind.
- No file under `src/lib/` imports React, `src/state/`, or `src/components/`.
- Do **not** build the "Choose Folder" button, the folder-name label, the fallback badge, the tree, the store, the shared types, or the classifier — those are Stories 1.2–1.7. The toolbar in this story is an empty styled region.
- `DESIGN.md`'s `components.*` block is not transcribed into `tokens.css`.

</intent-contract>

## Code Map

The repository currently contains **no application code**. Verified state at plan time: root holds `_bmad/`, `_bmad-output/`, `.claude/`, `.git/`, and nothing else; `src/` does not exist. Every path below is created by this story.

Investigated and confirmed by scaffolding `create-vite@9.2.0` into a scratchpad (not the repo):

- Template ships `react`/`react-dom` `^19.2.8`, `vite` `^8.2.2`, `@vitejs/plugin-react` `^6.1.0`, `typescript` `~6.0.2`, `@types/node` `^24.13.3`, `@types/react` `^19.2.18`, `@types/react-dom` `^19.2.4`, `oxlint` `^1.79.0`. Scripts: `dev`, `build` (`tsc -b && vite build`), `lint` (`oxlint`), `preview`.
- **`@vitejs/plugin-react` ships `^6.1.0`, not `6.1.1`** — must be rewritten to the exact pin. `exifreader` is absent — must be added.
- **`strict` appears in no `tsconfig*.json`.** `tsconfig.json` is a `files: []` + `references` stub only; the real compiler options are in `tsconfig.app.json` (`include: ["src"]`) and `tsconfig.node.json` (`include: ["vite.config.ts"]`).
- Template demo content to remove: `src/App.css`, `src/index.css` (contains `color-scheme: light dark` at line 20 and a `@media (prefers-color-scheme: dark)` block at line 33), `src/assets/` (`hero.png`, `react.svg`, `vite.svg`), `public/icons.svg`, and the counter/links body of `src/App.tsx`. `public/favicon.svg` is referenced by `index.html` — keep it.
- `oxlint` + `.oxlintrc.json` are the template's linter. Not an HTTP client, router, state library, CSS framework, or UI component library — **keep**.
- Template `.gitignore` already ignores `node_modules` and `dist`. It must be in place before the first `git add`.

Sources of truth to read while implementing (do not re-derive):
- `_bmad-output/planning-artifacts/ux-designs/ux-file-browser-2026-08-20/DESIGN.md` — frontmatter `colors` (17 keys), `typography` (8 roles), `rounded` (4 keys), `spacing` (10 keys) are the literal token source.
- `_bmad-output/planning-artifacts/ux-designs/ux-file-browser-2026-08-20/mockups/key-empty-state.html` — visual reference for exactly the cold-open state this story produces.
- `_bmad-output/planning-artifacts/architecture/architecture-file-browser-2026-09-02/ARCHITECTURE-SPINE.md` — AD-1 (stack), AD-11 (tokens), AD-12 (envelope), AD-16 (layering), and the "Source tree" block under Structural Seed, which is the authoritative directory layout.

## Tasks & Acceptance

**Execution:**

- **Scaffold, relocated** -- run `npm create vite@latest file-browser -- --template react-ts` verbatim inside the scratchpad, then move the generated `file-browser/` contents (including `.gitignore` and `.oxlintrc.json`) into the repository root -- the repo root is already named `file-browser` and is non-empty, so running the command in place would either nest a directory or prompt interactively. Do not delete or overwrite `_bmad*`, `.claude`, or `.git`.
- `package.json` -- replace `^` ranges with exact pins for `vite`, `react`, `react-dom`, `@vitejs/plugin-react`; add `exifreader` `4.44.1` to `dependencies`; leave `typescript` at `~6.0.2` -- AC requires pins and forbids a TS 7.x upgrade.
- `tsconfig.app.json`, `tsconfig.node.json` -- add `"strict": true` to `compilerOptions` -- the template omits it; AD-1 requires it on.
- `src/styles/tokens.css` -- transcribe `DESIGN.md`'s `colors`, `typography`, `spacing`, `rounded` into `:root` custom properties -- single source of design values (AD-11).
- `src/styles/app.css` -- global reset, full-height layout, toolbar region, two-pane split, hairline, independent pane scroll, empty-state styling; `var(--token)` only -- AD-11 forbids literals in component styles.
- `src/components/EmptyState.tsx` -- centered message component taking `message: string` -- reused by Stories 1.5/1.6 in three places.
- `src/App.tsx` -- replace the demo body with the shell: toolbar region, sidebar pane, detail pane, `EmptyState` in both panes with "Choose a folder to get started." -- the presentable cold open.
- `src/main.tsx` -- import `./styles/tokens.css` then `./styles/app.css` instead of `./index.css` -- token layer must load before component styles.
- `index.html` -- set `<title>File Browser</title>` -- the template leaves the scaffold name.
- Delete `src/App.css`, `src/index.css`, `src/assets/`, `public/icons.svg` -- template demo content carrying the banned `prefers-color-scheme` block.
- `src/lib/README.md` -- record the dependency-direction rule (`src/lib/` never imports React, `src/state/`, or `src/components/`) -- AC requires it be visible to a future contributor; also makes `src/lib/` non-empty for git.
- `src/lib/sources/.gitkeep`, `src/lib/detail/.gitkeep`, `src/state/.gitkeep`, `src/components/` (has `EmptyState.tsx`, no keep needed) -- git does not track empty directories, so "all exist" would fail on a fresh clone without these.
- **Commit** -- one commit on `master` after `npm run build` and `npm run lint` pass.

**Acceptance Criteria:**

- Given the repository root, when `ls` is run, then `index.html`, `package.json`, `vite.config.ts`, `tsconfig.json`, and `src/` exist at the root and `_bmad/`, `_bmad-output/`, `.claude/`, `.git/` are unmodified.
- Given `package.json`, when its dependency versions are read, then `vite` is exactly `8.2.2`, `react` and `react-dom` exactly `19.2.8`, `@vitejs/plugin-react` exactly `6.1.1`, `exifreader` exactly `4.44.1`, `typescript` is `~6.0.2`, and no HTTP client, analytics SDK, error-reporting SDK, router, state library, CSS framework, or UI component library is present.
- Given the pinned toolchain, when `npm run build` runs, then it exits 0 with zero TypeScript errors and `strict` is `true` in both `tsconfig.app.json` and `tsconfig.node.json`.
- Given the layering rule, when the tree is inspected, then `src/lib/`, `src/lib/sources/`, `src/lib/detail/`, `src/state/`, `src/components/`, and `src/styles/` all exist, each is tracked by git, `src/lib/README.md` states the rule, and `grep -rn "from 'react'\|from \"react\"\|\.\./state\|\.\./components" src/lib/` returns nothing.
- Given `DESIGN.md`'s four primitive blocks, when `src/styles/tokens.css` is read, then every `colors`, `rounded`, and flat `spacing` key is a `--{block}-{key}` property; every `typography` role emits one property per leaf as `--typography-{role}-{leaf-in-kebab-case}`; `--spacing-detail-pane-padding` is `var(--spacing-5)` and not `24px`; and no `components.*` key appears.
- Given the light-mode-only decision, when `grep -rn "prefers-color-scheme\|color-scheme\|@media\|box-shadow" src/ index.html` runs, then it returns nothing.
- Given the operational envelope, when `grep -rnE "fetch\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|IndexedDB|import\.meta\.env" src/` runs, then it returns nothing (or only `import.meta.env.DEV` / `.PROD`).
- Given the running app at cold open, when the page is loaded in a browser, then a toolbar region spans the full width above a 260px sidebar tinted `#F5F5F7` and a fluid white detail pane separated by one hairline, and both panes display "Choose a folder to get started."
- Given content taller than the viewport in one pane, when that pane is scrolled, then only that pane scrolls and the document body does not.

## Spec Change Log

## Review Triage Log

### 2026-09-06 — Review pass
- verdicts: 24 findings — high 0, medium 7, low 11, false 6, maybe-false 0
- findings:
  - `[medium]` `[patch]` README.md is still the unmodified Vite template — Verified: `head -1 README.md` read "# React + TypeScript + Vite". Grouped with the favicon finding (template branding survived the strip pass). Fix: README rewritten to describe File Browser, its scripts, and the local-only posture.
  - `[low]` `[reject]` The two implementation artifacts in the diff were never committed — Real but this is step-04 Finalize's own job, which commits them at the end of this pass; not a defect in the change.
  - `[low]` `[defer]` sprint-status.yaml not advanced — Verified still `backlog`. It is the caller's orchestration artifact and build-auto is barred from writing those fields.
  - `[low]` `[reject]` `npm run lint` cannot fail — Verified: a probe file with an unused variable printed a warning and `oxlint` still exited 0; `--deny-warnings` exits 1. Rejected: warning-only is the template's deliberate posture, a solo demo repo will not meet the defect, and making warnings fatal adds a gate nothing has shown is needed.
  - `[false]` `[reject]` `.detail-pane` reads the wrong token and `--colors-surface-detail` is dead — Refuted: the AC and the spec both name `{colors.surface-app}` for the detail pane, so the code is correct; AD-11 requires transcribing all four blocks in full, so an unconsumed token is the design, not a defect.
  - `[medium]` `[defer]` Focus indicator has nowhere legal to live — Verified: `--colors-focus-ring` is unconsumed and no `:focus-visible` rule exists. No bad outcome now (the shell has zero focusable elements); deferred with what Stories 1.5-1.7 must settle.
  - `[medium]` `[patch]` Shell renders no landmarks and no heading — Verified: `grep -cE "<header|<main|<aside|<nav|<h1" src/App.tsx` returned 0. Grouped with the duplicate-copy finding. Fix: `<header>` / `<nav aria-label="Folder tree">` / `<main aria-label="File details">`, class names unchanged.
  - `[low]` `[patch]` Cold-open copy announced twice with nothing to distinguish the panes — Grouped with the landmark finding; the accessible names on the two panes resolve it. The duplicate visible copy itself is required by the AC and was kept.
  - `[medium]` `[patch]` Document default typography is bound to the tree-row role — Verified at `src/styles/app.css:28-30`. Named harm: Story 1.6 tuning tree rows would silently restyle toolbar and detail-pane text. Fix: `font-size` and `line-height` deleted from `body`; `font-family` kept (identical across all eight roles).
  - `[low]` `[patch]` Detail-pane spacing alias pads the sidebar — Verified at `src/styles/app.css:96`. Fix: `.empty-state` now uses `var(--spacing-5)` directly.
  - `[low]` `[patch]` Node requirement recorded only in prose — Verified: no `engines`, no `.nvmrc`. Fix: `"engines": { "node": "^20.19.0 || >=22.12.0" }` added to package.json.
  - `[medium]` `[patch]` Favicon is still Vite's brand mark — Verified: `public/favicon.svg` carried `#863bff` / `#7e14ff` / `#47bfff`. Grouped with the README finding. Fix: replaced with a neutral folder glyph in the design's `#7DABF8`.
  - `[false]` `[reject]` Independent-pane-scroll criterion ships unverified — Refuted: measured in a real browser before this review (sidebar scrollTop reached 1200 with forced overflow while document scrollTop stayed 0) and again after patching. Its proposed fix would also edit this build's spec.
  - `[low]` `[defer]` DESIGN.md contradicts itself on the disclosure triangle — Pre-existing planning-artifact conflict, not caused by this change; recorded for Story 1.6.
  - `[false]` `[reject]` `main.tsx` non-null assertion on `getElementById('root')` — Refuted: `index.html` in this same repo declares `<div id="root">`; no reachable path to null was shown, and the code is the template's own.
  - `[low]` `[reject]` Detail pane collapses below a 260px viewport — Real but the intent explicitly specifies a single fixed desktop layout with no responsive breakpoints, and the fix adds a guard for a state never demonstrated reachable.
  - `[low]` `[patch]` package.json has no `engines` field — Same finding as the Node-prose row; shares its fix.
  - `[low]` `[reject]` No `<noscript>` fallback in index.html — Pure addition guarding a state not demonstrated reachable in a screen-shared demo with JavaScript enabled.
  - `[false]` `[reject]` `--colors-surface-detail` declared but unreferenced — Same refutation as the earlier surface-detail row: full transcription is what AD-11 requires.
  - `[medium]` `[patch]` `body` inherits the `tree-item` role's metrics — Same finding as the body-typography row; shares its fix.
  - `[medium]` `[patch]` README.md is the unmodified Vite template README — Same finding as the first row; shares its fix.
  - `[false]` `[reject]` The spec restates three ACs at a grep-able surface — Refuted: each restatement is a recorded reading of an AC that is literally unsatisfiable as written (`tsconfig.json` compiles nothing; `typography` keys are objects), and all three are argued in Design Notes. No bad outcome.
  - `[false]` `[reject]` Visual ACs' evidence stops at the static-text surface — Refuted: the toolbar height and tint, 260px sidebar tint, hairline colors, white detail pane, cold-open copy and color, and independent pane scroll were all measured in a live browser at 1440x900, twice.
  - `[low]` `[reject]` The dependency-direction AC passes vacuously — True but inherent to a scaffold story: `src/lib/` holds no source files yet. The AC asks for the rule to be recorded, which `src/lib/README.md` does; a lint-enforced import gate is complexity nothing has shown is needed.

## Design Notes

**Nested typography tokens.** `DESIGN.md`'s `typography` roles are objects (`fontFamily`, `fontSize`, `fontWeight`, `lineHeight`, sometimes `letterSpacing`), so a single `--typography-toolbar-title` cannot hold one. Emit one custom property per leaf; this is the only usable reading of "every key appears" and it keeps `var(--token)`-only consumption intact:

```css
:root {
  --typography-toolbar-title-font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
  --typography-toolbar-title-font-size: 13px;
  --typography-toolbar-title-font-weight: 600;
  --typography-toolbar-title-line-height: 1.3;
  --spacing-detail-pane-padding: var(--spacing-5); /* alias, never flattened to 24px */
}
```

**`strict` placement.** The AC names `tsconfig.json`, but that file is a references-only stub in this template — setting `strict` there compiles nothing. Enabling it in `tsconfig.app.json` and `tsconfig.node.json` satisfies AD-1's intent ("TypeScript `strict` stays on") and is what `npm run build` actually enforces.

**Scaffold relocation.** The AC's command is run verbatim, but in the scratchpad: the repo root is already `file-browser/` and already non-empty, so running it in place would nest `file-browser/file-browser/`, and `--overwrite` at root would destroy the BMAD framework. The generated contents are then moved up. The architecture's source tree confirms the app root and repo root are the same directory.

**Environment divergence (non-blocking).** Node is v22.20.0; the spine prefers Active LTS 24.x but states the hard requirement as ≥ 20.19 for Vite 8, which v22.20.0 satisfies. Recorded, not worked around.

**No I/O & Edge-Case Matrix.** This story's observable behaviors are build-time configuration and static layout, both covered by the Verification commands and the acceptance criteria; the spec template directs deleting the section rather than duplicating ACs into it. No test framework is added — the epic's acceptance evidence is the live demo path, and jsdom cannot evaluate the layout facts (260px sidebar on tint, independent pane scroll) that would be the only rows worth testing.

**Toolbar scope.** Only the region — background `--colors-surface-toolbar`, height `--spacing-toolbar-height`, bottom hairline. Its contents (button, folder name, fallback badge) belong to Story 1.5.

## Verification

**Commands:**
- `npm install` -- expected: exits 0; installed versions match the pins.
- `npm ls vite react react-dom @vitejs/plugin-react exifreader typescript` -- expected: prints `vite@8.2.2`, `react@19.2.8`, `react-dom@19.2.8`, `@vitejs/plugin-react@6.1.1`, `exifreader@4.44.1`, `typescript@6.0.x`.
- `npm run build` -- expected: exits 0, zero TypeScript errors, `dist/` produced.
- `npm run lint` -- expected: exits 0.
- `grep -rnE "fetch\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|[iI]ndexedDB|import\.meta\.env" src/` -- expected: no output.
- `grep -rn "prefers-color-scheme\|color-scheme\|@media\|box-shadow" src/ index.html` -- expected: no output.
- `grep -rn "from 'react'" src/lib/` -- expected: no output.
- `grep -rniE "#[0-9a-f]{3,8}\b" src/styles/app.css src/components/ src/App.tsx` -- expected: no output (all color values live in `tokens.css`).
- `git ls-files src/ | sort` -- expected: lists a tracked file inside each of `src/lib/`, `src/lib/sources/`, `src/lib/detail/`, `src/state/`, `src/components/`, `src/styles/`.

**Manual checks (if no CLI):**
- Serve the built output (`npm run preview`, background) and load it: toolbar region above a 260px tinted sidebar and a white detail pane, one hairline between them, "Choose a folder to get started." centered in both panes, no console error. Compare against `mockups/key-empty-state.html` for tone and proportion (the picker button in that mockup is Story 1.5 and is expected to be absent here).

## Auto Run Result

Status: done

**Implemented change.** The repository went from planning artifacts only to a running Vite 8 + React 19 + TypeScript app rooted at the repo root. The official `react-ts` template was scaffolded verbatim in a scratchpad and relocated to the root (the root is already named `file-browser` and already non-empty, so running the command in place would have nested a directory or prompted). Dependencies are pinned exactly, `strict` was turned on in the configs that actually compile, the template's demo content and branding were stripped, the layered directory skeleton was created with its dependency-direction rule recorded in `src/lib/README.md`, `DESIGN.md`'s four primitive blocks were transcribed into `src/styles/tokens.css`, and the shell renders a toolbar region above an independently-scrolling two-pane split with the cold-open empty state in both panes.

**Files changed**

- `package.json` — exact pins (`vite` 8.2.2, `react`/`react-dom` 19.2.8, `@vitejs/plugin-react` 6.1.1), `exifreader` 4.44.1 added, `typescript` left at `~6.0.2`, `engines` added.
- `package-lock.json` — resolved tree for the pinned dependencies.
- `tsconfig.app.json`, `tsconfig.node.json` — `"strict": true` added; `tsconfig.json` left as the references stub it is.
- `vite.config.ts`, `index.html` — template config kept; title set to "File Browser".
- `src/styles/tokens.css` — 64 `:root` custom properties covering every leaf of `colors`, `typography`, `spacing`, `rounded`; `--spacing-detail-pane-padding` kept as a `var()` alias; `components.*` not transcribed.
- `src/styles/app.css` — reset, full-height frame, toolbar region, two-pane split, independent pane scroll, empty state; `var(--token)` only.
- `src/App.tsx` — the shell: `<header>` toolbar region, `<nav aria-label="Folder tree">` sidebar, `<main aria-label="File details">` detail pane, `EmptyState` in both panes.
- `src/components/EmptyState.tsx` — centered muted copy taking `message` as a prop.
- `src/main.tsx` — mounts App, importing `tokens.css` before `app.css`.
- `src/lib/README.md` — the dependency-direction rule and the layer import table.
- `src/lib/sources/.gitkeep`, `src/lib/detail/.gitkeep`, `src/state/.gitkeep` — keep the empty layer directories tracked.
- `README.md` — rewritten for this project; `public/favicon.svg` — neutral folder glyph replacing Vite's brand mark.
- `.gitignore`, `.oxlintrc.json`, `public/favicon.svg` — template files kept (oxlint is none of the banned dependency categories).

**Review findings breakdown.** 24 findings across four layers: 0 high, 7 medium, 11 low, 6 false, 0 maybe-false.

- *Patches applied (5 entries, grouped from 9 findings):* template branding stripped from `README.md` and `public/favicon.svg` (medium); landmark elements and per-pane accessible names in `src/App.tsx` (medium); `body` no longer inherits the tree-row role's `font-size`/`line-height` (medium); `.empty-state` uses `var(--spacing-5)` instead of the detail-pane alias (low); `engines` added to `package.json` (low).
- *Deferred (3):* the missing focus-outline primitive (medium — Stories 1.5-1.7 need it and AD-11 leaves its home unsettled); `sprint-status.yaml` still `backlog` (low — the caller's artifact); DESIGN.md's disclosure-triangle self-contradiction (low — pre-existing, Story 1.6 will hit it).
- *Rejected, with reasons:* artifacts uncommitted — Finalize commits them in this same pass. `npm run lint` cannot fail — warning-only is the template's deliberate posture and making warnings fatal adds an undemonstrated gate. `.detail-pane` reads the wrong token / `--colors-surface-detail` is dead (twice) — refuted; the AC names `surface-app` and AD-11 requires transcribing all four blocks in full. Pane-scroll unverified — refuted by live measurement, and its fix would edit this spec. `getElementById('root')` non-null assertion — refuted; `#root` exists in `index.html`. Detail pane collapses under 260px — the intent specifies a single fixed desktop layout. Missing `<noscript>` — addition guarding an unreachable state. Spec restates three ACs at a grep-able surface — refuted; each restatement is a recorded reading of an AC that is literally unsatisfiable as written. Visual ACs unexercised — refuted by two rounds of browser measurement. Dependency-direction AC passes vacuously — inherent to a scaffold story; the AC asks for the rule to be recorded, and it is.

**Follow-up review recommendation: true.** First pass, no `high` patched, three `medium` entries patched (README/favicon, landmarks, body typography) — over the two-medium threshold. Patched counts by verdict: medium 3, low 2. The named unverified risk: the landmark choice made during patching (`<nav aria-label="Folder tree">` for the sidebar) is the structural foundation Stories 1.6 and 1.7 build their `role="tree"` inside, and a `nav` landmark wrapping an ARIA treeview has not been validated against the WAI-ARIA Treeview pattern or with a screen reader.

**Verification performed.** All re-run after patching. `npm run build` exit 0 (`tsc -b && vite build`, zero TypeScript errors under `strict`, `dist/` emitted). `npm run lint` exit 0. `npm ls` prints `vite@8.2.2`, `react@19.2.8`, `react-dom@19.2.8`, `@vitejs/plugin-react@6.1.1`, `exifreader@4.44.1`, `typescript@6.0.3`. All greps return empty: envelope (`fetch(`/`XMLHttpRequest`/`WebSocket`/`localStorage`/`sessionStorage`/`indexedDB`/`import.meta.env`), dark-mode and `@media` and `box-shadow` over `src/` and `index.html`, React and upward imports under `src/lib/`, hex literals outside `tokens.css`. `git ls-files src/` shows a tracked file in each of the six required directories. Live browser measurement at 1440x900 against `npm run preview`: toolbar `HEADER` 44px x 1440 on `rgb(246,246,248)` with a 1px `rgb(210,210,215)` bottom hairline and `box-shadow: none`; sidebar `NAV` 260px on `rgb(245,245,247)`; detail `MAIN` 1180px white; "Choose a folder to get started." in both panes in `rgb(99,99,102)` at 13px; with 4000px of forced content the sidebar scrolled to 1000 while the detail pane and document stayed at 0 and document `scrollHeight` stayed 900; zero console messages.

**Residual risks.**

- TypeScript resolves to `6.0.3`. `package.json` holds `~6.0.2` verbatim as the AC requires; the tilde permits patch drift and can never reach 7.x.
- Node here is v22.20.0, not the spine's preferred Active LTS 24.x. Above Vite 8's floor, and `engines` now records the real range.
- Most of the token layer has no consumer yet — 5 of 17 colors, 0 of 4 radii, 2 of 8 typography roles are read by `app.css`. That is what full one-pass transcription means; the first divergence would only surface when a later story consumes a token.
- The dependency-direction rule is prose in `src/lib/README.md`, not lint-enforced. Nothing prevents Story 1.2 from adding an upward import; the verification grep catches it only if someone runs it.
