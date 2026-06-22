# Verify Slide Facts

You MUST verify every fact before putting it on a slide. For any technical claim:

1. First check the **official Claude Code docs** at <https://code.claude.com/docs/en/overview>.
2. Then cross-check the local knowledge base at **`/Users/netanele/repos/AI-Dev`** (agentic-engineering techniques), and pull valuable material from there into the slides. When that repo has a `graphify-out/`, retrieve with Graphify instead of grepping the docs — point `--graph` at the absolute path so it works from any directory:

   ```bash
   graphify query "<topic>" --graph /Users/netanele/repos/AI-Dev/graphify-out/graph.json
   ```

   Also `explain "<concept>"` and `path "A" "B"` (same `--graph` flag). Each result lists its source as `src=docs/<file>.md`; open that file with Read to confirm the wording and capture the line number for the citation (Graphify gives file-level `src`, not line ranges, for prose docs).

Keep `path:line` citations to the AI-Dev knowledge base (e.g. `docs/ai-development.md:66-82`) so claims stay traceable.
