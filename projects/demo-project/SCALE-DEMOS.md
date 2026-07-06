# SCALE-DEMOS.md — the two demos that need a *large* repo

This small repo (~50–80K tokens) fits **whole** inside Opus's 1M window, so Claude
finds every caller and Graphify is low-leverage here. Two Session-1 concepts only
bite at scale — and they are **not the same failure**, so don't stage them as one.

---

## Slide 24 — "found 2 of 5 callers" → **narrate from a screenshot**

The slide's stated mechanism is *"the other three callers were outside the context
window"* (finiteness). On a real large repo today, `grep` is exhaustive and Claude
iterates, so a clean "outside-the-window" miss is hard to stage live without it
collapsing into the *grep-doesn't-scale* story — which is **Graphify's** lesson
(slide 42), a different topic.

Slide 24 is already a dark worked-example/story slide. **Keep it narrated** from the
deck (or a pre-captured screenshot). Use this repo only to show the *contrast*: in
`DEMOS.md`'s Plan-Mode demo, Claude finds **all five** callers because the small repo
fits — that success is what the large repo *can't* guarantee.

---

## Graphify (slides 42–45) — **the live big-repo demo**

This is where a large codebase pays off reliably.

### 1. Pick a large repo (do this before the session)
Clone one **≥100K-LOC** OSS Python repo **outside** `AI-Courses` (never inside it):
```bash
git clone --depth 1 https://github.com/apache/airflow ~/scratch/airflow
# alternatives: home-assistant/core (clearest "communities"), django/django
```
Rehearse once — confirm it has an obviously high-fan-in symbol to query.

### 2. Show the grep problem first (slide 42)
```bash
cd ~/scratch/airflow
grep -rc "def " . | wc -l        # thousands of definitions
grep -rn "<some_symbol>" . | wc -l   # thousands of matches — which ones matter?
```

### 3. Build + query the graph (slides 43–44)
```bash
uv tool install graphifyy        # CLI is `graphify`
```
Build the graph — inside Claude Code with the skill (matches the slides):
```
/graphify .
```
…or from the CLI with **no API key** needed (AST-only):
```bash
graphify update .                # writes graphify-out/ (graph.html, GRAPH_REPORT.md, graph.json)
```
(Bare `graphify .` also works but does a *semantic* build that needs an LLM key —
`GEMINI_API_KEY` / `ANTHROPIC_API_KEY` / etc.) Open `graph.html` for **god nodes** +
**communities**, then:
```bash
graphify query "what calls <some_symbol>?"
graphify explain "<a god-node module>"
```
The structured answer is the complete call set the grep pass couldn't rank.

### 4. Name the threshold
Say *why* the small repo can't show this: window size is a **model** property
(Sonnet ~200K, Opus ~1M); Graphify is high-leverage only above ~50K LOC and on
tightly-coupled code (slide 45).

---

## Graphify on this repo — slides 42–44 are demonstrable *here*
Only slide-41 ("grep returns thousands of matches") needs the big checkout above. The
god-nodes / communities (42) and the install-&-query commands (43–44) work on this repo.
Build a **code-only** graph (scoping to `src` keeps the prose docs out):
```bash
graphify update src
graphify explain "auth"  --graph src/graphify-out/graph.json              # the auth god-node + its edges
graphify query "what calls validateToken" --graph src/graphify-out/graph.json
```
`validateToken()` is the top **god node**; the query returns all five callers —
`subscription`, `me`, `stripe_event`, `all_users`, `require_auth` — i.e. the slide-24 tree
recovered structurally. Inside Claude Code you can also just ask *"What's coupled with billing?"*.
> Use `query` **without** a trailing `?` — graphify's matcher misses the start node otherwise.

It's the mechanism on a small scale; the dramatic grep-vs-graph payoff is the big checkout above.
