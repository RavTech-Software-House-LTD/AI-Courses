"""SaaS billing API — demo app entrypoint.

Boots with:  uv run uvicorn src.main:app --reload

This wiring is also what gives `validateToken()` its five callers across
auth / middleware / api / billing / admin / webhooks (slide-24 tree).
"""
from __future__ import annotations

from fastapi import FastAPI

from src.admin import users as admin_users
from src.api import users
from src.billing import api as billing_api
from src.webhooks import stripe

app = FastAPI(title="demo-billing-api")
app.include_router(users.router)
app.include_router(billing_api.router)
app.include_router(admin_users.router)
app.include_router(stripe.router)


@app.get("/healthz")
async def healthz() -> dict:
    return {"ok": True}
