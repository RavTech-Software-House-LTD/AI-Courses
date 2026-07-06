# CLAUDE.md — demo-billing-api

> The constitution for this repo. Loaded every turn (slides 29-30). Concise on
> purpose: every line is paid each turn, and the first lines carry the most weight
> (primacy) — so the must-never-happen rules lead.

## Forbidden (must never happen)
- **No `float` for money** — use `Decimal` (or integer cents). A rounding bug here is a billing incident.
- **No `requests`** — use `httpx`; the app is async end to end.
- **Never skip `validateToken()`** on an authenticated route.
- **Never log a raw token** or a full card number.

## Conventions (must do)
- All endpoints are `async def` and return plain dicts / Pydantic models.
- Token auth: call `validateToken()` first; treat a `None` result as unauthorized.
- Money rules live next to money code — see `src/billing/CLAUDE.md` (loads on demand).

## Stack
- Python 3.12 · FastAPI · httpx · Pydantic v2. Package manager: **uv** (never pip).

## Commands
- `uv sync` — install deps into `.venv`
- `uv run uvicorn src.main:app --reload` — run the API (`/docs` for Swagger)
- `uv run python -c "import src.main"` — quick import/boot check

## Open questions
- Webhook signature verification is stubbed; real Stripe verification is later-session work.
