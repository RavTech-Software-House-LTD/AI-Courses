---
name: add-billing-endpoint
description: Scaffold a new authenticated billing endpoint following this repo's conventions (async, validateToken first, Decimal money, db-layer call). Use when adding a route under src/billing/ or src/api/.
---

# Add a billing endpoint

Only this name + description sit in context up front; these steps (the body) load
**on invoke** (slide 34). Follow them to add an endpoint that matches the repo.

1. Add an `async def` handler to the right router in `src/billing/api.py`
   (or `src/api/<area>.py`).
2. First line of the body: `principal = validateToken(token)`; return
   `{"error": "unauthorized"}` when it's `None`.
3. Read/write through a `src/db.py` function — never inline storage.
4. Money is `Decimal` (see `src/billing/CLAUDE.md`); stringify it at the edge.
5. Register the router in `src/main.py` if it's new.
6. Show the diff and one example request.

Mirror the existing `subscription()` handler in `src/billing/api.py` as the template.
