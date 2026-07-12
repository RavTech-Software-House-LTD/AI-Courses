# Slide Title Format (Topic / Subtopic)

Every **content slide** states its identity in two parts — a **Topic** and a **Subtopic** — split across three places that must stay in sync:

| Place | Holds | Example |
| --- | --- | --- |
| **Kicker** — `.s-kicker` (small line above the title) | the **Topic** | `Claude Code` |
| **Title** — `.s-title` (big headline) | the **Subtopic** only | `Installation` |
| **Footer, bottom-right** — `.s-foot`'s second `<span>` | `Session N · {Topic}` | `Session 1 · Claude Code` |

So a slide about installing Claude Code reads: kicker `Claude Code`, title `Installation`, footer `Session 1 · Claude Code`.

## Rules

- **Title = subtopic only.** Never repeat the topic in the headline (not `Claude Code – Installation`, just `Installation`).
- **Kicker = topic only.** No `§N` section numbers and no finer sub-section labels (not `§3 · Setup`, just `Claude Code`).
- **Footer right span** is always `<b>Session N</b> · {Topic}` — the **Topic**, never a `§N` label — using the middot `·` (matches the left footer's separator). Do not use a hyphen.
- **Case:** store the Topic in normal case. `.s-kicker` is `text-transform:uppercase`, so the kicker renders uppercase while the footer shows the same string as-is — author it once, in normal case.
- **Monospace identifiers** stay wrapped in `<code>` inside the subtopic, e.g. `Configuration (<code>settings.json</code>)`, `<code>/compact</code>`, `<code>CLAUDE.md</code> structure`.
- **Consistent Topic vocabulary per deck** so slides group cleanly. Session 1's topics: `Agentic Engineering` · `Course info` · `Claude Code` · `Prompt Engineering` · `Prompting Best Practices` · `Context Ceiling` · `Context Engineering` · `Graphify` · `Wrap-up`.

## Exempt slides

The **cover** (first slide, `.hero`) and the **closing** section slide (`.section`) have no `.s-kicker`/`.s-title` — leave their bespoke headline and footer as-is.

## Keep the overview map in sync

The overview slide-map (toggled with `O`) is **data-driven**: each card reads its Topic from `.s-kicker` and its Subtopic from `.s-title`, and is color-coded by Topic via the `TOPICS` array in the deck's `<script>`. Therefore:

- **Never hardcode titles into the overview** — let it read from the slides, so reordering and retitling stay automatically in sync.
- Adding a new Topic means adding a `['Topic','תווית בעברית','#lightBgColor','#darkBgColor']` entry to `TOPICS` (otherwise it falls back to grey) — index `[1]` is the **Hebrew label** for the EN/HE toggle (repeat the English string when the topic is a product name like `Claude Code`). The overview uses the **light-bg color** (`[2]`, on white cards); the stepper uses both colors (see below). `TCOLOR` is built as `Object.fromEntries(TOPICS.map(t=>[t[0],t[2]]))` — never `fromEntries(TOPICS)` directly, or every color lookup silently maps to the Hebrew label instead.

## Topic stepper (always on, every content slide)

Every **content slide** shows a **topic stepper** across the very top: **all** of the deck's topics, in deck order, with **the current slide's topic highlighted** and the rest muted (faded colored dot + grey label). This gives a persistent "you are here / how far along" progress cue as the deck advances.

- It is **JS-injected**, not hand-written per slide: a `slides.forEach` reads each slide's Topic from `.s-kicker` and builds a `.topicbar` (a `.tstep` per topic, `is-now` on the match) from the **same `TOPICS` array** the overview uses. Each `.tstep` carries both colors as CSS vars: `--c` (light-bg) and `--cd` (dark-bg). **Never hardcode the stepper into slide markup.**
- The `TOPICS` array (deck `<script>`) is the **single source of truth** for topic **order + colors**, consumed by *both* the overview map and the stepper — edit it in one place.
- **The active pill must stay readable on every background.** On **light** slides it's the mid color (`--c`) + white text. On **dark / hero / section** slides it switches to the **bright variant** (`--cd`) + **navy ink** (`#0a1f3d`) so it pops off the navy background instead of blending in — never leave a dark-blue/grey pill on a navy slide. Inactive dots also use `--cd` on dark slides for visibility.
- **Exempt:** the cover and closing slide (no `.s-kicker`/Topic) get **no** stepper — the injector skips any slide whose kicker isn't a known Topic.
- Keep it **compact** (one row, no wrap, `justify-content:space-between`); after adding/renaming topics, confirm it still fits 1280px wide with no overflow and doesn't clip dense slides.

## Markup skeleton

```html
<div class="s-head"><span class="s-kicker">Claude Code</span></div>
<h2 class="s-title">Installation</h2>
…
<div class="s-foot"><span>DDoS & RavTech · Agentic Engineering</span><span><b>Session 1</b> · Claude Code</span></div>
```

## Bilingual decks (EN/HE toggle)

The session decks are bilingual: every translatable string is authored twice as sibling spans — `<span class="t-en">English</span><span class="t-he">עברית</span>` — toggled by `body.he-mode` (hud button 🌐 / key `L`). For titles/kickers/footers this means:

- **Kicker**: wrap both labels inside `.s-kicker`; the Hebrew label must equal `TOPICS[i][1]` character-for-character. Kickers whose Hebrew equals the English (product names) stay unwrapped — the JS `biText()` helper falls back to the raw text.
- **Footer right span**: `<span><span class="t-en"><b>Session 1</b> · Claude Code</span><span class="t-he"><b>מפגש 1</b> · Claude Code</span></span>` — wrap on *every* content slide ("Session" itself translates even when the Topic doesn't).
- **The JS matches topics on the `.t-en` span only** (`biText(...).en`); the overview map and stepper emit both spans so they follow the toggle automatically. Never match on `.s-kicker.textContent` — with two language spans it returns both languages concatenated and every lookup misses.
- **Always supply both spans in a pair** — a missing twin makes the string vanish in one language. Keep `t-en`/`t-he` counts equal per file.
