---
paths: ["src/api/**", "src/billing/**"]
---

# API & billing endpoint rules

Path-scoped (see the `paths:` frontmatter) — this file costs **zero tokens** until
Claude reads a file under `src/api/` or `src/billing/`. That conditional load is the
biggest token-saving lever (slide 31).

- Authorize first: `principal = validateToken(token)`; return
  `{"error": "unauthorized"}` (or HTTP 401) when it's `None`.
- Endpoints stay thin: parse → authorize → call a `src/db.py` function → shape the
  response. No business logic inline.
- Return JSON-serializable values only — stringify `Decimal` at the edge.
