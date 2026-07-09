# Audit checklist — the three money-rule checks

Loaded on demand (progressive disclosure level 3): this file costs zero context
until the SKILL.md body sends Claude here.

## 1. Float-tainted amounts

Money must be integer cents (`CLAUDE.md`). SQLite's non-strict typing happily
stores a REAL in an INTEGER column — exactly how float money sneaks into prod.

```sql
SELECT id, subject, amount_cents, typeof(amount_cents)
FROM invoices WHERE typeof(amount_cents) != 'integer';
```

## 2. Negative amounts

A negative invoice is a refund modeled wrong — those belong in a credit-note
flow, not as negative cents.

```sql
SELECT id, subject, amount_cents FROM invoices WHERE amount_cents < 0;
```

## 3. Orphan invoices

Every invoice must belong to a known user; an orphan usually means a deleted
tenant with live receivables, or an injection.

```sql
SELECT i.id, i.subject, i.amount_cents
FROM invoices i LEFT JOIN users u ON u.subject = i.subject
WHERE u.subject IS NULL;
```
