# Bilingual EN/HE Decks — RTL Behavior

All five session decks **and six of the seven bootcamp pages** are bilingual: a HUD toggle (🌐 button, or key **L**) switches the whole page between English (LTR) and Hebrew (RTL). This rule defines what flips and what must **not** flip when switching to Hebrew. Session-title/kicker/footer/TOPICS specifics live in @.claude/rules/slide-titles.md; this file governs RTL layout behavior. Bootcamp-specific additions are in the last section.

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

## Arrows in prose — two branches, decided by operand type

`→` and `←` are **not** bidi-mirrored (both are absent from `BidiMirroring.txt`), so the browser renders exactly the glyph you typed. But they *are* bidi-class ON (neutral), so the surrounding operands decide which way the fragment is read. The discriminator is **operand type**, because it decides which direction the reader parses the fragment:

- **A Hebrew word on either side** → the reader parses RTL → **flip the glyph to `←`, and nothing else.** No wrapper. `→`/`←` are both ON, so the swap is layout-neutral; reading order was already correct, only the glyph was backwards.
  **The instinctive `direction:ltr;unicode-bidi:isolate` is the WRONG fix here** — it corrects the arrowhead but puts the source on the physical left, so an RTL reader still meets the *destination* first. That version was shipped once and rejected; don't reintroduce it.
- **Both operands are `<code>`/English identifiers** → the reader parses LTR by code instinct → **keep `→`, wrap the pair in `direction:ltr;unicode-bidi:isolate`** (the `.ltr` class on the bootcamp pages). This is needed *because* `[dir="rtl"] code{direction:ltr}` makes every inline `<code>` a neutral to the outer algorithm, so `<code>A</code> → <code>B</code>` is all-neutral inside Hebrew, resolves RTL, and lays the boxes out backwards.
- **Plain-text Latin chains** (`rule → slash command → skill → plugin → MCP`) → **nothing needed**; strong-L on both sides of each arrow resolves LTR for free.

Two traps: (a) **sweep every arrow, not just the ones inside `t-he` spans** — an arrow on a shared line still renders in Hebrew mode, and there the `.ltr` wrap is the fix, since flipping the glyph would break English mode; (b) **a translation can move an arrow between branches** — `44 concepts → tasks` is a Latin chain needing nothing, but `44 מושגים ← משימות` has Hebrew operands and needs the flipped glyph. Re-check each arrow *after* translating around it.

Arrows inside `.mono`/`.term`/`.doc` panels, file trees and diagrams are out of scope — those containers are pinned LTR wholesale.

## QA checklist for any RTL change

- Screenshot the affected slide at 1280×720 in both `?lang=he` and default; confirm no overflow/clipping and that animations/diagrams are identical (unmirrored) in both.
- Confirm `t-en` count == `t-he` count in the file, and the `git diff` touches **zero** `.notes-src` lines.
- Count with the full attribute — `grep -o 'class="t-he"'`. A loose `t-he` substring grep matches inside unrelated names (`part-head`, `context-engineering`) and silently inflates the count.
- **The balance check cannot catch a *missed* translation** — an element left entirely in English keeps `t-en`/`t-he` equal. The check that does catch it is a TreeWalker over the **live** DOM at `?lang=he`, listing visible text nodes not inside `.t-en`/`.t-he`/`code`/`.mono`/`.ltr`; every remaining hit should be a product name, URL, or number. Walk the live DOM — a detached `cloneNode` doesn't inherit `body.he-mode` and shows both languages.

## Bootcamp pages (`course/bootcamp/`)

Six of the seven pages — `index.html` and `lab-1`…`lab-5` — carry the same mechanism as the decks: the `t-en`/`t-he` span contract, `setLang`/`toggleLang`, the `L`/`ך` key, the shared `localStorage['rtCourseLang']` key (so language follows the presenter deck → lab) and the `?lang=he` override. They are scrolling documents, not decks, so there is no arrow-key navigation, no counter, and no `.notes-src` layer.

**`student-project.html` is deliberately English-only and has no toggle.** Its payload is the verbatim kickoff prompt students paste into Claude Code, and its copy button reads `#kickoff.textContent` — bilingual twins there would put two languages on the clipboard. Do not "finish the set" by translating it.

Additions these pages introduce, which apply to any new bilingual page in this repo:

- **The `.ltr` helper** — `.ltr{direction:ltr;unicode-bidi:isolate}`. Use it for a Latin/numeric/arrow **fragment inside Hebrew prose**. Do *not* reach for `.mono` here: `.mono` also switches the font to JetBrains Mono, which is wrong for prose.
- **Digit ranges get wrapped.** Any `digit–neutral–digit` fragment inside a Hebrew twin goes in `<span class="ltr">` — `10:00–16:00`, `1–2`, `2 × 60`, `(1.1–7.1)`. Unwrapped, the bidi algorithm resolves the neutral as RTL and the two numbers **swap**: `10:00–16:00` renders as `16:00–10:00`. Prefer translating units (`~13 min` → `~13 דק׳`) over wrapping, where it reads naturally — a number next to a Hebrew word is safe on its own.
  **This diverges from the decks**, which today ship some unwrapped ranges (`מפגשים 1–2`). Those are unnoticed misses, not a convention — the same shape was fixed as a bug in Session 2 (`4–5` rendering as `5–4`). Don't "correct" the bootcamp back to the deck behaviour.
- **Mirrored operators.** `≥` `≤` `«` `»` carry `Bidi_Mirrored=Yes`: at an RTL embedding level the browser silently substitutes the opposite glyph, so `Node.js ≥ 20` renders as `≤ 20` — a factually wrong statement, not just a cosmetic one. Wrap in `.ltr` or rephrase (`20 ומעלה`).
- **Markup inside a twin is duplicated, not wrapped around.** When a translatable string contains `<a>`, `<b>` or `<code>`, re-include that markup inside *both* twins rather than splitting the sentence into three span pairs around it. Two anchors end up in the DOM, one per language, and only one is ever visible — that is intended, and it is how "code stays English" is satisfied.
- **Author twins at the leaf text level.** `body.he-mode .t-he{display:inline}` means a twin must never wrap a `<ul>`, `<li>`, or block `<div>` — wrap *inside* each one.
- **Physical properties.** These pages use logical properties (`margin-inline-start/end`) rather than `[dir="rtl"]` overrides wherever the declaration is direction-dependent. `margin-inline-start:auto` on a flex spacer is the important one: plain `margin-left:auto` absorbs free space behind the item in RTL, so trailing badges (`.tmin`, `.kind`, `.dtime`, `.part-time`) collapse against their heading instead of holding the opposite edge.
