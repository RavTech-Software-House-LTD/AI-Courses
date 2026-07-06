---
description: Run the canonical slide-19 "engineered prompt" refactor on validateToken().
---

In `src/auth.py`, `validateToken()` returns `None` for expired tokens instead of
raising. Make it raise a new `TokenExpired` exception, keep the signature, and update
the five callers (`middleware`, `api/users`, `billing`, `admin`, `webhooks`) to handle
it. Add a minimal test. Show the diff only.
