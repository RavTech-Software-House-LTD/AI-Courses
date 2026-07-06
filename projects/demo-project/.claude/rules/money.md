# Money handling

Always-on rule (no `paths:` frontmatter) — loaded every session, like CLAUDE.md.
Each rule below passes the slide-40 tests: names a specific lib/type, shows a
good/bad example, and prevents a real mistake.

- **Money is `Decimal` or integer cents — never `float`.**
  - Bad:  `total = 0.1 + 0.2`            → `0.30000000000000004`
  - Good: `total = Decimal("0.1") + Decimal("0.2")`
- **HTTP calls use `httpx`, never `requests`** (the app is async).
  - Bad:  `requests.get(url)`
  - Good: `resp = await client.get(url)`  # httpx.AsyncClient
