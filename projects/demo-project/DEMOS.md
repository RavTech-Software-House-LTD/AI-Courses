# DEMOS.md — Session-1 live runbook

Copy-paste scripts so the instructor never improvises. **Everything here reproduces
live on this small repo.** The two demos that need a *large* codebase (slide-24
missed-callers, Graphify at scale) live in [`SCALE-DEMOS.md`](SCALE-DEMOS.md).
Session-3 concepts (MCP · skills · slash commands · plugins) live in
[`SESSION3-WALKTHROUGH.md`](SESSION3-WALKTHROUGH.md).

> ## ⟲ Reset between runs (important)
> The demos **edit files** and consume the planted states below. Before re-running (or
> for the next cohort), reset the tree — don't commit demo edits:
> ```bash
> git reset --hard session-1     # back to the tagged baseline
> # or, to keep new untracked files: git checkout -- .
> ```
> The refactor demos overlap on the `validateToken` async state, so reset between them.

> **Planted states (don't "fix" before demoing):**
> - `src/auth.py` → `validateToken()` returns `None` on expiry instead of raising (slide-19 target).
> - `src/webhooks/stripe.py` → money as `float` (the `money-reviewer` target).
> - `tests/money_goal_demo.py` → **red by design** (Session-5 `/goal` target); excluded from
>   bare `uv run pytest`, so it never reddens the Session-4 gates. Leave it failing.

### Setup (once)
```bash
cd ~/repos/demo-project
uv sync
uvx mcp-server-sqlite --help    # pre-warm: first MCP spawn downloads ~37 pkgs (do it before class)
uv run uvicorn src.main:app --reload   # optional: http://127.0.0.1:8000/docs
```
Then start Claude Code from inside the repo: `claude`.

---

## Slash commands — the 10 (slide 12)
| Command | What to show on this repo |
|---|---|
| `/help` | the full command + keybinding list |
| `/init` | bootstraps a `CLAUDE.md` — **this repo already has one**, so demo on a throwaway copy (`cp -r ~/repos/demo-project /tmp/demo-init && cd /tmp/demo-init && rm CLAUDE.md`) |
| `/clear` | wipe the thread between unrelated tasks |
| `/model` | switch Sonnet ↔ Opus mid-session |
| `/resume` | reopen a past session by id (needs a prior session) |
| `/memory` | list loaded `CLAUDE.md` + rules; toggle auto-memory |
| `/context` | what fills the window (categories) |
| `/compact` | compress history, keep going |
| `/mcp` | list the `billing-db` server |
| `/agents` | list / dispatch `money-reviewer` |

## Claude Code basics · session anatomy · agent loop (slides 8–14)
- `/help`, `/model`, `/context`. Then make a one-line edit to show the **agent loop**
  (Reason → Act → Observe) and **session anatomy** (header · `⏺` tool call / `⎿` result ·
  inline `+`/`−` diff · status bar with model · tokens):
  ```
  Add a one-line docstring to healthz() in src/main.py.
  ```
- Note the **PostToolUse hook** firing after the edit (the "money is Decimal" echo from `.claude/settings.json`).

## Plan Mode — what & when, enforcement (slides 15–16)
- Enter with **Shift+Tab ×2** (default → acceptEdits → plan). Prompt:
  ```
  Make validateToken() async across the whole codebase.
  ```
- On this small repo Claude reads everything and the plan enumerates **all five callers**
  (middleware, api/users, billing, admin, webhooks) → **success**. That's the deliberate
  contrast with the large-repo failure in SCALE-DEMOS.md.
- Read-only enforcement: in plan mode Read/Grep/Glob run; Write/Edit/Bash are blocked until you approve.

## Anatomy of a prompt — the 6 layers (slide 18)
The slide-18 example *is* this repo. Show the labeled prompt (each clause = one layer):
```
You are a senior Python reviewer.                 # 1 Role
# src/auth.py → def validateToken(tok): ...        # 2 Context
Make validateToken() async.                        # 3 Task
Keep the signature; add no new deps.               # 4 Constraints
Return a unified diff only.                         # 5 Format
e.g. db.fetch(...) -> await db.fetch(...)           # 6 Examples
```

## Vague vs. engineered (slide 19)
Run both, compare:
```
fix the bug in my code
```
then:
```
In src/auth.py, validateToken() returns None for expired tokens instead of raising.
Make it raise a new TokenExpired exception, keep the signature, update the five callers,
add a minimal test. Show the diff only.
```
(Saved as the `/demo-refactor` command — see bottom.)

## Seven techniques (slide 20) — one prompt each, on this repo's files
1. **Be specific** — "In `src/billing/api.py`, make `_amount_due` handle `seats` of 0 without dividing by zero." (not "fix billing")
2. **Multishot** — give 2–3 `<example>` input→output pairs before asking for a 4th.
3. **Give a role** — "You are a senior security reviewer. Audit `src/auth.py` for token-handling flaws."
4. **XML structure** — wrap the ask: `<context>…</context><task>…</task>`.
5. **Let it think** — "Before editing, list the call sites of `validateToken()` and your plan."
6. **Chain prompts** — step 1 "list callers"; step 2 "refactor caller #1"; inspect between.
7. **Long data first** — paste a long log/file *first*, then ask the question last (≈30% lift).

## Claude Code tips (slide 21)
1. **Be directive** — "Make healthz() return the app version" (not "could you suggest…").
2. **Reference files by path** — "In `src/billing/api.py`, …" beats "the billing code".
3. **Point at an example** — "Add `GET /billing/invoices`, following the pattern in `subscription()` in `src/billing/api.py`."
4. **Plan first on big changes** — Plan Mode (above).
5. **`/clear` between tasks** — don't drag one task's history into the next.

## Prompt anti-patterns (slide 22)
| ✗ Anti-pattern | ✓ Better (on this repo) |
|---|---|
| "fix my code" | file · function · current vs desired (the slide-19 engineered prompt) |
| paste the whole repo | only the files the task touches (`src/auth.py` + its callers) |
| "be careful with money" | "use `Decimal`, never `float`" (the planted `stripe.py` bug) |
| one giant prompt | a chain of inspectable steps (technique #6) |
| "make it good" | show one example (technique #1) |

---

## Context engineering (slides 25–40)

### See it — `/context` (slide 26)
```
/context
```
Walk the categories (system · MCP tools · custom agents · memory · skills · messages · buffer).
> **Why this readout is clean:** this is a standalone repo (deliberately *outside* the course
> content repo), so `/context` shows only your global `~/.claude` + this repo's own `.claude/`
> — not the course's slide-authoring rules. That scoping is itself the lesson: context comes
> from the tree you launch Claude in.

### `CLAUDE.md` — the constitution (slides 29–30)
Open `CLAUDE.md`: ordered **Forbidden → Conventions → Stack → Commands**, leading with the
must-never rules (primacy — first tokens weigh most). Contrast with `README.md` (the human "what").

### Memory hierarchy (slide 32)
```
/memory
```
Shows the layers that stack at launch (recency: closer-to-work read last):
- **User** — `~/.claude/CLAUDE.md` (your prefs everywhere)
- **Project** — `./CLAUDE.md` (this repo's constitution)
Then touch a billing file → the **subfolder** layer loads lazily:
```
Read src/billing/api.py and summarize the endpoint.
```
→ `src/billing/CLAUDE.md` is now loaded (4th layer, on-demand). The only layer you can't show
locally is **managed policy** (org-level, enforced) — mention it. `/memory` also toggles
**auto-memory** (Claude's own notes at `~/.claude/projects/<slug>/memory/MEMORY.md`, slide 33).

### Rules — always-on vs path-scoped (slide 31)
- `money.md` has no `paths:` → always loaded (visible in `/memory` from turn one).
- `api.md` has `paths: ["src/api/**","src/billing/**"]` → loads **on demand**. The billing read
  above also pulls it in. Re-run `/context` to see both appear. That conditional load is the
  biggest token-saving lever.

### Skills — lazy body + `disable-model-invocation` (slide 34)
- `/context` shows `add-billing-endpoint`'s *name+desc* only; invoke it to load the body:
  ```
  Use the add-billing-endpoint skill to add GET /billing/invoices.
  ```
- **A/B for the lever:** there's a second skill, `legacy-export`, flagged
  `disable-model-invocation: true`. Its description is **dropped from context entirely** — it
  does *not* appear in `/context` and Claude won't auto-use it, but `/legacy-export` still works.
  Show both side by side: one description present, one hidden.

### MCP — names up front, schemas deferred (slide 35)
```
/mcp
```
Lists the `billing-db` server from `.mcp.json` (tool *names* loaded; schemas deferred until used).
The server auto-creates an empty `./billing.db`, so `/mcp` works with no setup.
- **Pre-warm** `uvx mcp-server-sqlite` once before class (cold first spawn downloads packages and
  can look like a hanging server).
- The deck also shows an **http** server and **`${ENV}`** secrets — e.g.
  `{"type":"http","url":"…","headers":{"Authorization":"Bearer ${TOKEN}"}}`. Mention these; don't
  wire a live token into the demo.
- **Fallback** if `uvx` is unavailable, swap `.mcp.json` for the always-available filesystem server:
  ```json
  { "mcpServers": { "files": { "type": "stdio", "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-filesystem", "."] } } }
  ```

### Subagents / custom agents (slides 36–37)
Dispatch the read-only `money-reviewer` — it runs in its own window and returns only a summary:
```
Use the money-reviewer agent to review src/webhooks/stripe.py.
```
It flags the planted `float`. `/agents` lists it; `/context` shows its name+desc. (This is the
only **read-only** demo, so it's safe to re-run without resetting.)

### `/compact` and `/clear` (slide 38)
- After a refactor: `/compact focus on the auth work` → token count drops, `CLAUDE.md` stays.
- `/clear` → wipes the thread for an unrelated task (contrast: `/compact` keeps it, summarized).

### What to add & cut — the 6 levers (slide 39)
| Lever | Demo (all above) |
|---|---|
| `/context` | the readout |
| `/compact` | compress mid-session |
| `/clear` | reset between tasks |
| `paths:` | the `api.md` path-scoped rule |
| `disable-model-invocation` | the `legacy-export` A/B |
| `subagent` | the `money-reviewer` dispatch |

### Rule-writing tests (slide 40)
Open `.claude/rules/money.md` and run each rule against the 3 tests: specific lib/type? good/bad
example? prevents a real mistake? (All three pass — that's why it's a good rule.)

---

## Saved command (spec §2)
```
/demo-refactor
```
Runs the slide-19 engineered prompt verbatim (its body loads only when you call it).
