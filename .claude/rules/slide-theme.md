# Slide Theme Consistency

Keep every slide on the exact same theme. All five session decks share one visual system, applied **per-shape** — the `.pptx` theme XML is just default Office, so do *not* rely on it.

When building or refining any slide, match the existing slides exactly. Never introduce new colors, fonts, or layouts; copy structure from an existing slide. The goal is that all slides look identical in theme.

**One sanctioned exception:** a **chat box** — any depiction of a prompt/message being sent to Claude — renders in Claude's own clay/cream brand palette, *not* the system below, so it reads as the real Claude UI. See @.claude/rules/chat-window.md. The exception is scoped to the chat-box element only; every other shape on the slide stays on this theme.

**Palette:**
- Navy `#0A1F3D` / deep `#0E2138`
- Blue `#1E4D8B`
- Cyan `#00C8FF`
- Orange `#FF7A00`
- Text greys `#51637C` / `#7C8AA3`
- Light fills `#DCE6F1` / `#EAF1F9` / `#F4F8FC`, white `#FFFFFF`
- Red `#DC4B3E` for warnings / anti-patterns

**Fonts:**
- **Trebuchet MS** — headings
- **Calibri** — body
- **Consolas** — code

These are the PowerPoint-installed equivalents of the HTML's Heebo/Rubik/JetBrains Mono. Use these in `.pptx`, not the web fonts.
