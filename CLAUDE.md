# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

This repo backs an **online course on Agentic Engineering with Claude Code** (RavTech, Hebrew/English). The core work is **building and refining the five session presentation decks** — each an interactive **single-file HTML deck** living in its own `course/session-N/` folder:

| Session deck (the HTML deliverable) | Topic |
| --- | --- |
| `course/session-1/RavTech-Session1-Foundations.html` | Foundations |
| `course/session-2/RavTech-Session2-SpecDriven-Compounding.html` | Spec-driven & compounding engineering |
| `course/session-3/RavTech-Session3-MCP-Skills-Plugins.html` | MCP, skills & plugins |
| `course/session-4/RavTech-Session4-Harness-Governance.html` | Harness & governance |
| `course/session-5/RavTech-Session5-Workflows-AgentTeams.html` | Workflows & agent teams |

Each session folder also keeps a same-named **`.pptx`** as legacy source — kept for reference, **not** the deliverable (see @.claude/rules/course-structure.md). Edit the HTML decks directly; reach for the **pptx** skill only when touching a legacy `.pptx`, and **hebrew-docx** for Hebrew Word documents.

**All five sessions — and six of the seven `course/bootcamp/` pages (`index.html` + `lab-1`…`lab-5`; `student-project.html` is deliberately English-only) — are bilingual (EN/HE toggle):** every prose string is authored twice as `<span class="t-en">…</span><span class="t-he">…</span>` siblings, toggled by a hud button (🌐 / key `L`) that flips `<html dir>` + `body.he-mode` (shared `rtCourseLang` localStorage key; `?lang=he` URL override). **Always supply both spans** — a missing twin vanishes in one language. Code, terminals, chat boxes, diagrams, and product names stay English and pinned LTR; the Hebrew presenter notes (`.notes-src`) are a separate, notes-only layer — never mix the two. See @.claude/rules/slide-titles.md for the bilingual kicker/footer/TOPICS contract.

This is a *content* repo — there is **no build system or test suite**, and no compile step. The only `npm` footprint is a tooling-only `package.json` pinning **`@playwright/cli`** (used to screenshot / PDF-export the HTML decks); `node_modules/` and `package-lock.json` are gitignored and regenerated with `npm install`. Don't add app dependencies or a build pipeline.

## Rules (must follow)

These are enforced project rules — read them in full:

- **Per-session folder structure** — @.claude/rules/course-structure.md
- **Slide theme consistency** — @.claude/rules/slide-theme.md
- **Slide title format (Topic / Subtopic)** — @.claude/rules/slide-titles.md
- **Chat-box design (the Claude window)** — @.claude/rules/chat-window.md
- **Slide navigation behavior** — @.claude/rules/slide-navigation.md
- **Bilingual EN/HE decks & RTL behavior (animations always LTR)** — @.claude/rules/bilingual-rtl.md
- **Verify slide facts** — @.claude/rules/verify-facts.md

## Demo projects (`projects/` — the theory made runnable)

Beyond the decks, the repo carries **two real, self-contained demo codebases** under `projects/`, checked in as course reference material. They are the live-demo counterpart to the slides: every concept the sessions teach is shown working in real code, so each demo *is* the slide made real.

| Folder | What it is | Anchors |
| --- | --- | --- |
| `projects/demo-project/` | **demo-billing-api** — a deliberately small FastAPI multi-tenant SaaS billing API whose real payload is its `.claude/` context-engineering layer (`CLAUDE.md`, always-on + path-scoped rules, a skill, a custom agent, `settings.json`, `.mcp.json`, nested `src/billing/CLAUDE.md`). | The **through-line for all five sessions** — S1 context engineering built live, growing S2 (spec-driven) → S3 (MCP/skills) → S4 (harness/governance) → S5 (workflows/agent teams). See its own `README.md` · `DEMOS.md` · `SCALE-DEMOS.md`. |
| `projects/bmad-habit-demo/` | A **real, end-to-end BMAD Method v6.9.0 greenfield run** — a habit tracker (React+Vite / Express / SQLite), flagship feature *streaks*; 13 workflows across all four BMAD phases, full transcripts in `demo-run/`. | **Session 2** (spec-driven & compounding) — the running BMAD example. |

**Each demo is its own repo, not this content repo.** Unlike the decks, both are genuine projects with their own toolchain (`demo-project`: `uv` + `.venv`; `bmad-habit-demo`: `npm` workspaces `api/` + `web/`) and their own `.claude/` layer that registers project-scoped skills. When working inside `projects/<demo>/`, follow *that* folder's `CLAUDE.md`, rules, and build/test commands, and keep paths folder-local — the course repo's "content-only, no build system" rule stops at `projects/`.

## Supporting HTML (syllabi + overview deck)

Single-file pages with inline CSS/vanilla JS; only external dependency is Google Fonts (CDN). Preview by opening in a browser.

- **Syllabi** (`RavTech-Agentic-Engineering-Syllabus*.html`) — **Hebrew-only**, RTL (`<html lang="he" dir="rtl">`). Just write Hebrew.
- **Overview deck** (`RavTech-8-Levels-Overview.html`, "The 8 Levels of Agentic Engineering") — **bilingual**, English-primary with a HE toggle. Every string is authored inline twice: `<span class="t-en">…</span><span class="t-he">…</span>`. A `#langToggle` toggles `he-mode` on `<body>`; CSS shows one language. **Always supply both spans** — a missing pair vanishes in one language.

Keep `code`/`.mono` LTR (`direction:ltr; unicode-bidi:isolate`) even inside RTL. Reuse the shared RavTech brand tokens defined in each file's `:root` (palette `--rt-navy #0a1f3d` / `--rt-cyan #00c8ff` / `--rt-accent #ff7a00`; fonts **Heebo**/**Rubik** UI, **JetBrains Mono** code) rather than hardcoding values.

## Conventions

- Citations to the AI-Dev knowledge base use `path:line` form (e.g. `docs/ai-development.md:66-82`) — see Rule 2. Historical structured slide data (`pptx-build/deck-levels.json`, `AI-Maturity-Deck-Omitted-Items.md`) is removed from the tree but recoverable from git.
- Conventional Commits (`docs(deck):`, `refactor(deck):`, `chore(cleanup):`). `.gitignore` covers `.playwright-mcp/`, Office lock files (`~$*`), and `.DS_Store`.
