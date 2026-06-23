# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

This repo backs an **online course on Agentic Engineering with Claude Code** (RavTech, Hebrew/English). The core work is **building and refining the five session presentation decks**:

| File | Session topic |
| --- | --- |
| `RavTech-Session1-Foundations.pptx` | Foundations |
| `RavTech-Session2-SpecDriven-Compounding.pptx` | Spec-driven & compounding engineering |
| `RavTech-Session3-MCP-Skills-Plugins.pptx` | MCP, skills & plugins |
| `RavTech-Session4-Harness-Governance.pptx` | Harness & governance |
| `RavTech-Session5-Workflows-AgentTeams.pptx` | Workflows & agent teams |

For any `.pptx` work use the **pptx** skill; for Hebrew Word documents use **hebrew-docx**.

This is a *content* repo — there is **no build system or test suite**, and no compile step. The only `npm` footprint is a tooling-only `package.json` pinning **`@playwright/cli`** (used to screenshot / PDF-export the HTML decks); `node_modules/` and `package-lock.json` are gitignored and regenerated with `npm install`. Don't add app dependencies or a build pipeline.

## Rules (must follow)

These are enforced project rules — read them in full:

- **Per-session folder structure** — @.claude/rules/course-structure.md
- **Slide theme consistency** — @.claude/rules/slide-theme.md
- **Slide title format (Topic / Subtopic)** — @.claude/rules/slide-titles.md
- **Chat-box design (the Claude window)** — @.claude/rules/chat-window.md
- **Slide navigation behavior** — @.claude/rules/slide-navigation.md
- **Verify slide facts** — @.claude/rules/verify-facts.md

## Supporting HTML (syllabi + overview deck)

Single-file pages with inline CSS/vanilla JS; only external dependency is Google Fonts (CDN). Preview by opening in a browser.

- **Syllabi** (`RavTech-Agentic-Engineering-Syllabus*.html`) — **Hebrew-only**, RTL (`<html lang="he" dir="rtl">`). Just write Hebrew.
- **Overview deck** (`RavTech-8-Levels-Overview.html`, "The 8 Levels of Agentic Engineering") — **bilingual**, English-primary with a HE toggle. Every string is authored inline twice: `<span class="t-en">…</span><span class="t-he">…</span>`. A `#langToggle` toggles `he-mode` on `<body>`; CSS shows one language. **Always supply both spans** — a missing pair vanishes in one language.

Keep `code`/`.mono` LTR (`direction:ltr; unicode-bidi:isolate`) even inside RTL. Reuse the shared RavTech brand tokens defined in each file's `:root` (palette `--rt-navy #0a1f3d` / `--rt-cyan #00c8ff` / `--rt-accent #ff7a00`; fonts **Heebo**/**Rubik** UI, **JetBrains Mono** code) rather than hardcoding values.

## Conventions

- Citations to the AI-Dev knowledge base use `path:line` form (e.g. `docs/ai-development.md:66-82`) — see Rule 2. Historical structured slide data (`pptx-build/deck-levels.json`, `AI-Maturity-Deck-Omitted-Items.md`) is removed from the tree but recoverable from git.
- Conventional Commits (`docs(deck):`, `refactor(deck):`, `chore(cleanup):`). `.gitignore` covers `.playwright-mcp/`, Office lock files (`~$*`), and `.DS_Store`.
