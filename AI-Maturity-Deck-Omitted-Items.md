# Companion — Omitted "Comprehensive-Tail" Items

**Deck:** `AI-Maturity-Deck.html` — *The 8 Levels of Agentic Engineering Maturity*.

The deck ships the **curated** set: ~65 on-thesis, code-bearing items, one real snippet per slide. This file lists the **peripheral agentic tail** — items that exist in the AI-Dev corpus and *would* appear in the "comprehensive" version, but were left off the slides because they're name-drops without strong, teachable snippets.

**Scope of this file (read carefully):**
- ✅ **Included here:** the agentic-engineering "long tail" (extra MCP servers, agent/UI/video tools, autonomous wrappers, hosted-agent runtimes).
- ❌ **Not here:** the ~100 *general-tech* items in the corpus (50+ AWS services, Neo4j/Cypher internals, OAuth/OIDC, SOLID, K8s, generic CI/CD). Those were scoped out one decision earlier (deck is *agentic-engineering only*). They can be emitted as a separate appendix on request.
- ⬆ **Promoted into the deck** (so deliberately *absent* from this file): `browser-use`, `Understand-Anything`, `CLI-Anything`, `Greptile`/`/greploop`, `CCAutoRenew`, `CLAUDE.md anti-patterns`, and the extra decision tables.

Every row keeps its AI-Dev citation (`path:line`) so any item can be promoted into the deck later.

---

## Level 4 — Compounding Engineering

| Item | One-line purpose | AI-Dev citation | Why omitted |
|---|---|---|---|
| **Unsloth** | Fine-tuning + RL framework; ~2× faster training, up to ~70% less VRAM via custom Triton kernels. | `docs/ai-development.md:234` | Model *training*, not the agentic-IDE loop — adjacent topic. |
| **SageMaker** | End-to-end ML platform: notebooks, training jobs, hosted endpoints. | `docs/cloud-aws.md:97` | MLOps platform; off the agentic-maturity thesis. |
| **Supabase** | Postgres-backed BaaS (auth, storage, edge functions, `pgvector`). | `docs/ai-development.md:282` | Managed backend infra, not an agentic capability. |

## Level 5 — MCP, Skills & Plugins

| Item | One-line purpose | AI-Dev citation | Why omitted |
|---|---|---|---|
| **MCP-UI** | A UI surface for MCP interactions. | `docs/ai-development.md:155` | Name-drop; no config/code in corpus. |
| **Blender MCP** | Exposes Blender for 3D-model creation via MCP. | `docs/ai-development.md:156` | Domain-specific demo MCP; peripheral. |
| **Anthropic code execution with MCP** | Token-efficient pattern: run code via MCP instead of inlining tool output. | `docs/ai-development.md:154` | Conceptual pattern; covered implicitly by the MCP slides. |
| **Vercel agent-browser** | Headless/agentic browser built for LLM-driven workflows. | `docs/ai-development.md:201` | One of several browser tools; `browser-use` was promoted instead. |
| **Google Stitch** | Design-to-code from a prompt. | `docs/ai-development.md:212` | Generative-UI tool; off-core. |
| **AG-UI** | Agent-driven UI protocol. | `docs/ai-development.md:213` | Emerging protocol; name-drop. |
| **thesys C1** | Generative UI for agents. | `docs/ai-development.md:214` | Generative-UI tool; name-drop. |
| **Remotion** | Programmatic video via React; viable as a Claude skill. | `docs/ai-development.md:254` | Media-generation tool; off-thesis. |
| **Google Veo 3.1** | Text/image-to-video model. | `docs/ai-development.md:255` | Media model; not agentic tooling. |
| **claude-video** | FFmpeg pulls frames, Whisper transcribes, Sonnet reasons over both. | `docs/ai-development.md:263` | Video-understanding demo; peripheral. |

## Level 6 — Harness & Governance

| Item | One-line purpose | AI-Dev citation | Why omitted |
|---|---|---|---|
| **AI Guardrails** | Input/output filtering, schema enforcement, policy checks. | `docs/ai-development.md:225` | Guardrails concept already covered conceptually on the L6 governance slide. |
| **Open Foundry** | Open-source foundry for safety-tested / fine-tuned models. | `docs/ai-development.md:226` | Model-supply governance; adjacent. |
| **LangChain / LangGraph / LangSmith** | Python/JS LLM + agent orchestration stack with tracing. | `docs/ai-development.md:146` | Third-party orchestration; the deck teaches Claude-native primitives. |

## Level 7 — Background Agents & Dynamic Workflows

| Item | One-line purpose | AI-Dev citation | Why omitted |
|---|---|---|---|
| **Aperant (Auto-Claude) / Cognetivy** | Autonomous Claude wrappers. | `docs/ai-development.md:145` | Third-party autonomy wrappers; name-drop. |
| **AgentCore** | AWS runtime for building and hosting agents on Bedrock models. | `docs/cloud-aws.md:98` | Cloud-vendor agent runtime; adjacent. |
| **Bedrock Agents** | Multi-step reasoning, ReAct prompting, action groups, session management. | `docs/detailed-aws-architecture-diagram.html:706-715` | AWS-hosted agent orchestration; off the Claude-Code thesis. |

## Level 8 — Autonomous Agent Teams

| Item | One-line purpose | AI-Dev citation | Why omitted |
|---|---|---|---|
| **Anthropic Managed Agents** | Anthropic-hosted agent runtime. | `docs/ai-development.md:144` | Hosted-runtime name-drop; no setup snippet in corpus. |

---

*Generated as the companion to `AI-Maturity-Deck.html`. To pull any item onto a slide, it already carries a resolvable `path:line` citation.*
