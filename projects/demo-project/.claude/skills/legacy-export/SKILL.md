---
name: legacy-export
description: Export a tenant's billing history to a legacy CSV format. Rarely needed — kept manual so its description never sits in context.
disable-model-invocation: true
---

# legacy-export

`disable-model-invocation: true` (slide 34, and the lever on slide 39): this skill's
**description is dropped from context entirely** — it won't appear in `/context` and
the model won't auto-invoke it. You can still run it by hand with `/legacy-export`.
Contrast it with `add-billing-endpoint`, whose description *is* always loaded — that
A/B is the whole demo.

Steps (load only when you invoke this):
1. Read the tenant's subscription via `get_subscription()` in `src/db.py`.
2. Emit `subject,plan,seats,unit_price_cents` as CSV.
3. Write it to `exports/<subject>.csv`.
