# Billing — subtree rules

Loaded **only** when Claude reads a file under `src/billing/` — a nested
`CLAUDE.md` (slide 32 memory hierarchy / spec §2 on-demand load). Keep the money
rules next to the money code so they cost zero tokens until billing work begins.

- Amounts are **integer cents** internally; build a display `Decimal` only at the
  API edge. Never use `float` for money anywhere in this subtree.
- Every billing endpoint must call `validateToken()` before touching a subscription.
- Stripe signature verification lives in `../webhooks/stripe.py` — don't duplicate it here.
