# Session 1 — Rebuild Blueprint

**Deck:** `RavTech-Session1-Foundations.pptx` → restructured around 6 topics.
**Audience:** senior devs, new to agentic engineering. **Rich but concise.**
**Slides EN · speaker notes HE · live Zoom cohort.** Target ≈ 48–52 slides (~140 min).

**Companion HTML (instructor screen-shares live):**
- `RavTech-ContextMap.html` — §5 flagship (built ✓)
- `RavTech-AgentLoop.html` — §3, the ReAct loop (to build)
- `RavTech-8-Levels-Overview.html` — reuse in §1
- `How-Graphify-Works.html` — reuse in §6

**Preserved assets:** `assets/context-screenshots/context-shot-{1,2,3}` — the real `/context` shots → §5.

**Global fact-fixes (verified):**
- Auto-memory lives at `~/.claude/projects/<slug>/memory/MEMORY.md` (first 200 lines / 25KB), **not** `.claude/auto/*`. On by default; `/memory` toggles it. No `/memory list` / `/memory toggle-auto`.
- Memory precedence: **Managed policy → User → Project → Local**; concatenated, recency-weighted; only managed policy is hard-enforced.
- Plan Mode **presents the plan inline** for approval — does NOT auto-write `plans/*.md`. (Reframe: "ask it to save the plan.")
- Window size is a **model** property (Sonnet ≈200K, Opus ≈1M); caching ≠ bigger window.
- Install: `curl -fsSL https://claude.ai/install.sh | bash`; `brew install --cask claude-code`.
- Graphify: `pip install graphifyy` / `uv tool install graphifyy` (CLI `graphify`); quickstart `/graphify .` → `graphify-out/` (`graph.html`, `GRAPH_REPORT.md`, `graph.json`); repo `github.com/safishamsi/graphify` ✓.

---

## §1 · INTRO (compact framing)
| New | Title | Source | Content / fixes |
|--|--|--|--|
| 1 | Title | keep `s1` | update subtitle to 6-topic framing |
| 2 | Agenda | edit `s2` | reframe to the 6 topics |
| 3 | 5-session roadmap | keep `s3` | — |
| 4 | What is agentic engineering | edit `s4` | enrich: "LLMs using tools on env feedback in a loop" |
| 5 | The paradigm shift | keep `s5` | — |
| 6 | The 8 Levels (overview) | keep `s6` | compact; hook → 8-Levels HTML |
| 7 | The Context Ceiling | keep `s10` | the motivating problem |
| 8 | Context Ceiling — example | condense `s11` | reveal missed callers |
_Drop s7 (why-a-model), s8 (L1), s9 (L2)._

## §2 · PROMPT ENGINEERING — fundamentals (NEW)
| New | Title | Source | Content |
|--|--|--|--|
| 9 | What is prompt engineering & why | NEW ← `s4` | model-agnostic core skill |
| 10 | Anatomy of a great prompt | NEW ← `s26` | role · context · task · constraints · format · examples |
| 11 | Before → after | NEW ← `s11` | a weak vs strong prompt, same task |

## §3 · CLAUDE CODE — how it works + essentials
| New | Title | Source | Content / fixes |
|--|--|--|--|
| 12 | Introducing Claude Code | keep `s12` | — |
| 13 | The agent loop (ReAct) | keep `s13` | hook → AgentLoop HTML |
| 14 | Installation | edit `s14` | `| bash`; `brew install --cask claude-code` |
| 15 | IDE integration | keep `s15` | — |
| 16 | Main slash commands | keep `s16` | verify list (all correct) |
| 17 | Main configurations | NEW ← `s16` | `settings.json`: permissions/defaultMode, model/effort, where config lives, hooks (1-line) |
| 18 | Anatomy of a session | keep `s17` | — |
| 19 | Plan Mode — what & when | merge `s18`+`s21` | FIX: inline plan, not a file |
| 20 | Plan Mode — activate & safety | edit `s19` | Shift+Tab×2; read-only enforced; FIX plan-file line |
_Drop s20 (plan-file slide); fold corrected bits into 19/20._

## §4 · PROMPT ENGINEERING — best practices, tips & tricks (NEW)
| New | Title | Source | Content |
|--|--|--|--|
| 21 | Best-practice techniques | NEW ← `s7` | specific · multishot · role · XML · let-it-think · long-data-first · chain |
| 22 | Claude Code tips & tricks | NEW ← `s34` | be directive · reference files by path · parallelize · iterate · /clear between tasks |
| 23 | Prompting anti-patterns | NEW ← `s33` | vague · over-prescriptive · no examples |

## §5 · CONTEXT ENGINEERING — manage the window
| New | Title | Source | Content / fixes |
|--|--|--|--|
| 24 | Every token fights for its place | edit `s22` | enrich: cheapest-mechanism-that-guarantees-presence |
| 25 | What's in the window | edit `s23` | FIX caching myth |
| 26 | `/context` — see it (real shots) | edit `s24` | **3 screenshots preserved**; categories |
| 27 | The Context Map | NEW ← `s28` | hook → ContextMap HTML; `~/.claude` 4 layers |
| 28 | Where files live (global vs project) | NEW ← `s32` | the file-location map |
| 29 | CLAUDE.md — the constitution | keep `s25` | README vs CLAUDE.md |
| 30 | CLAUDE.md — structure & order | merge `s26`+`s27` | — |
| 31 | Rules — modular & scoped | NEW ← `s33` | always-on vs `paths:` glob = token saver |
| 32 | Memory hierarchy | edit `s28` | FIX precedence; drop "auto" layer |
| 33 | Auto-memory + `/memory` | merge `s30`+`s29` | FIX path + commands |
| 34 | Skills — load on demand | NEW ← `s16` | name+desc up front, body on invoke |
| 35 | MCP — tools in your window | NEW ← `s13` | names up front, schemas deferred; `/mcp` |
| 36 | Subagents — a fresh window | NEW ← `s9` | isolated context; only summary returns |
| 37 | Custom agents (light) | NEW ← `s12` | `.claude/agents/`; deep dive → S5 |
| 38 | `/compact` — how it works | NEW ← `s31` | auto + manual; keeps recent + CLAUDE.md |
| 39 | What to add / cut / when | NEW ← `s40` | the manage decision slide |
| 40 | Hierarchical CLAUDE.md | keep `s32` | monorepo scoping |
| 41 | Anti-patterns & rule-writing | merge `s33`+`s34` | 3 tests |
| 42 | Compound rules → Session 2 | keep `s35` | bridge |

## §6 · GRAPHIFY
| New | Title | Source | Content / fixes |
|--|--|--|--|
| 43 | The problem | keep `s36` | grep doesn't scale |
| 44 | How it works | keep `s37` | hook → How-Graphify HTML |
| 45 | Install & use | edit `s38` | FIX: `pip install graphifyy`, `/graphify .`, `graphify-out/` |
| 46 | When it pays off | keep `s39` | — |

## WRAP
| New | Title | Source | Content / fixes |
|--|--|--|--|
| 47 | Key takeaways | edit `s40` | align to 6 topics |
| 48 | Homework | edit `s41` | FIX graphify install step |
| 49 | Resources & next | edit `s42` | FIX graphify; repo URL ok |

_Optional trims if long: 8, 22, 37, 40._
