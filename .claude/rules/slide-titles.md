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
- Adding a new Topic means adding a `['Topic','#color']` entry to `TOPICS` (otherwise it falls back to grey).

## Markup skeleton

```html
<div class="s-head"><span class="s-kicker">Claude Code</span></div>
<h2 class="s-title">Installation</h2>
…
<div class="s-foot"><span>DDoS & RavTech · Agentic Engineering</span><span><b>Session 1</b> · Claude Code</span></div>
```
