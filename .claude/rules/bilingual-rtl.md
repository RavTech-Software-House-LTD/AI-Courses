# Bilingual EN/HE Decks — RTL Behavior

All five session decks are bilingual: a HUD toggle (🌐 button, or key **L**) switches the whole deck between English (LTR) and Hebrew (RTL). This rule defines what flips and what must **not** flip when switching to Hebrew. Session-title/kicker/footer/TOPICS specifics live in @.claude/rules/slide-titles.md; this file governs RTL layout behavior.

## The mechanism

- Every translatable string is authored twice as sibling spans: `<span class="t-en">English</span><span class="t-he">עברית</span>`. CSS shows one per mode. **Always supply both spans** — a missing twin makes the string vanish in one language; keep `t-en`/`t-he` counts equal per file.
- The toggle (`setLang`) sets `<html dir="rtl">` + `<html lang="he">` and adds `body.he-mode`. Choice persists in `localStorage['rtCourseLang']` (shared across the three decks); `?lang=he` in the URL overrides (used for QA screenshots).
- Presenter notes (`.notes-src`) are a separate, Hebrew-only layer rendered into the already-RTL `#notes` panel — never wrap them in `t-en`/`t-he`, never translate them as part of a body sweep.

## Animations ALWAYS stay LTR (hard rule)

**Every animation must remain left-to-right in both languages — animations never mirror in RTL.** Position/keyframe-driven motion is authored against physical `left`/`top`, and diagrams encode a left-to-right narrative (source → output, install → ship, red → green); mirroring them breaks the motion and the meaning.

How it's enforced (already in each deck's `<style>`):

```css
[dir="rtl"] [class*="anim-"],[dir="rtl"] [class*="lit-"],[dir="rtl"] .s-body > *:has([class*="anim-"],[class*="lit-"]){direction:ltr}
```

This pins both the animated element and its **layout container** (the `.s-body` child that holds it) to LTR, so grid/flex columns keep their designed order. It covers the two animation-class conventions in these decks: `anim-*` (keyframe position/size animations like `anim-rail`/`anim-sweep`/`anim-needle`/`anim-ratchet`) and `lit-*` (sequenced highlight animations like `lit-node`).

**When adding a new animation:**
- Give the animated element (or its wrapper) an **`anim-*` or `lit-*` class** — the rule above then keeps it LTR automatically. This is the required convention for any position/keyframe/sequence animation.
- If the animation lives inside a named diagram container instead, that container must be in the deck's unconditional LTR pin list (see below).
- After adding one, screenshot the slide in **both** `?lang=he` and default and confirm the animation renders identically.

## Other things that stay LTR (never mirror)

Pinned unconditionally via `direction:ltr` on their class, plus `unicode-bidi:isolate` for inline code:

- **Code, terminals, config/file panels, chat boxes, diagrams**: `code`, `.mono`, `.term`, `.doc`, `.cmdfile`, `.cwin`, `.cwin-field`, and per-deck diagram wrappers (`.ctxrt`, `.subq`, `.stair-wrap`, `.tlegbar`, `.flowmap`, `.flowmap-mount`, `#flowmap`). Their text content is English regardless of mode.
- **Presenter chrome that must keep a fixed button order**: `[dir="rtl"] .hud{direction:ltr}` keeps the top-right menu as lang · Notes · Overview · (Flow ·) Full in both languages. Overview/flowmap headers (`#ovHead`, `#fmHead`) also stay LTR.
- **Directional prose diagrams** (arrows/columns showing a flow) that are *not* animated and *not* in a pinned class: pin the layout container inline with `direction:ltr` so its columns don't reverse.

## What DOES flip in Hebrew (correct RTL behavior)

- Slide prose: titles, leads, cards, tables, callouts right-align and read right-to-left.
- **Keyboard arrows swap**: in RTL, **→ goes back** and **← goes forward** (matching the reading direction); in English they're the usual → next / ← back. `PageUp`/`PageDown`/`Space`/`↑`/`↓` are direction-agnostic and unchanged.

The **slide counter** (`#counter`, top-left) is an exception — it is pinned LTR (`[dir="rtl"] #counter{direction:ltr}`) so it always reads `current / total`; inverting it to `total / current` reads like "slide 40 of 37".

## QA checklist for any RTL change

- Screenshot the affected slide at 1280×720 in both `?lang=he` and default; confirm no overflow/clipping and that animations/diagrams are identical (unmirrored) in both.
- Confirm `t-en` count == `t-he` count in the file, and the `git diff` touches **zero** `.notes-src` lines.
