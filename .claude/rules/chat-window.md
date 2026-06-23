# Chat-Box Design — the Claude Window

Every depiction of **a prompt or message being sent to Claude** (a "chat box") uses one shared component — the Claude chat window — so all chat boxes across every session deck look identical. The canonical reference is **Session 1, slide 10** ("Anatomy of a great prompt"); slide 11 ("Same task, two prompts") shows the composer-only form.

## Sanctioned exception to slide-theme.md

This is the **one deliberate departure** from @.claude/rules/slide-theme.md. A chat box intentionally renders in **Claude's own brand palette** — clay `#D97757`, warm cream `#FAF9F5` / `#FFFFFF`, a serif "Claude" wordmark — **not** the deck's navy/cyan system, because it must read as the real Claude UI. The exception is **scoped to the chat-box element only**: titles, body copy, foot, and every other panel stay on the deck theme. Do not "correct" a chat box back to navy/cyan, and do not bleed clay/cream onto non-chat elements.

## When it applies

Use the Claude window **only** for content that represents a prompt/message to Claude (or a chat exchange). Do **not** use it for these — leave them in the deck's normal dark `.mono` panel style:

- terminal / CLI transcripts (`npm install …`, `graphify …`, command output)
- config or code files (CLAUDE.md, rules, JSON), diffs, file trees
- token-budget boxes and agent action logs

For example, Session 1 slide 8's "task ✓/✗ files" panel is an **action log, not a chat box** — it stays dark.

## Two forms

1. **Full window** — title bar (clay sunburst logo + serif "Claude" + model pill) above a composer. Use when the chat box is the slide's focus (slide 10). Optional: number each prompt line with a `.num` chip to map it to an outside legend.
2. **Composer-only** — just the `.cwin-field` card + clay send button, no title bar. Use for inline prompt inputs, especially several side by side (slide 11). The clay send button carries the Claude identity without repeating the chrome.

Keep the model pill on the latest model (currently **Opus 4.8**).

## Canonical CSS — copy into each deck's `<style>`

Decks are **standalone single-file HTML** — there is no shared stylesheet, so paste this block into every deck that shows a chat box. Today only `course/session-1/RavTech-Session1-Foundations.html` defines it; sessions 2–5 copy it verbatim when built.

```css
.cwin{background:#faf9f5;border:1px solid #e6e1d6;border-radius:16px;overflow:hidden;box-shadow:0 16px 38px rgba(10,31,61,.18)}
.cwin-bar{display:flex;align-items:center;gap:9px;padding:11px 15px;background:#fff;border-bottom:1px solid #ece7dc}
.cwin-bar .nm{font-family:Georgia,'Times New Roman',serif;font-size:16px;font-weight:600;color:#1f1d1a}
.cwin-pill{margin-left:auto;font-size:11.5px;color:#6f6a5e;background:#f4f1ea;border:1px solid #e6e1d6;border-radius:20px;padding:3px 11px}
.cwin-body{padding:15px 16px}
.cwin-field{border:1px solid #e6e1d6;border-radius:14px;background:#fff;box-shadow:0 2px 8px rgba(10,31,61,.05)}
.cwin-prompt{padding:14px 16px 4px;color:#2b2a27}
.cwin-tools{display:flex;align-items:center;gap:11px;padding:9px 12px 10px}
.cwin-plus{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:7px;border:1px solid #e6e1d6;color:#a39a86;font-size:16px;line-height:1}
.cwin-hint{font-size:11.5px;color:#b3ab9a}
.cwin-send{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;background:#d97757;flex:none}
```

Prompt text uses the deck's `.mono` font; `.cwin-prompt` ink is `#2b2a27`. The clay **sunburst logo** and the **send-arrow** are inline SVGs — copy them verbatim from Session 1 slide 10 (inside `.cwin-bar` and `.cwin-send`).

## Markup skeletons

Full window:

```html
<div class="cwin">
  <div class="cwin-bar"><svg …clay sunburst…></svg><span class="nm">Claude</span><span class="cwin-pill">Opus 4.8 ▾</span></div>
  <div class="cwin-body"><div class="cwin-field">
    <div class="mono cwin-prompt">…the prompt…</div>
    <div class="cwin-tools"><span class="cwin-plus">+</span><span class="cwin-hint">Claude can edit files, run code &amp; search</span><span class="cwin-send"><svg …arrow…></svg></span></div>
  </div></div>
</div>
```

Composer-only (override the field to cream on a light slide):

```html
<div class="cwin-field" style="background:#faf9f5">
  <div class="mono cwin-prompt">…the prompt…</div>
  <div class="cwin-tools"><span class="cwin-plus">+</span><span class="cwin-send"><svg …arrow…></svg></span></div>
</div>
```
