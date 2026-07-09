# Billing data audit — example report format

> Fictional run, for format only. Loaded on demand, like references/.

## Check 1 — float-tainted amounts: FAIL

| id | subject | amount_cents | typeof |
|----|---------|--------------|--------|
| 42 | acme    | 1999.99      | real   |

Fix: re-issue invoice 42 with an integer-cents amount (199999 ≠ 1999.99 — confirm
intended value with billing before touching data).

## Check 2 — negative amounts: PASS

## Check 3 — orphan invoices: FAIL

| id | subject | amount_cents |
|----|---------|--------------|
| 57 | ghost   | 5000         |

Fix: confirm whether `ghost` is a deleted tenant; if so, void invoice 57 via the
credit-note flow.

---
**Summary: 2 of 3 checks failed (2 offending rows).**
