---
description: Draft (never insert) a JSON invoice payload for a tenant, following the repo money rules.
argument-hint: "<subject> <amount_cents>"
allowed-tools: Bash(date *), Bash(sqlite3 *)
---
<!-- Positional args are 0-BASED: $0 = first arg, $1 = second ($N is shorthand
     for $ARGUMENTS[N]). The bang-backtick lines below run at prompt-expansion
     time (BEFORE Claude sees this prompt); their output is pasted in place.
     allowed-tools pre-approves date and sqlite3 — but note the split: `date`
     runs with NO prompt, while `sqlite3` still triggers ONE permission prompt,
     because settings.json lists Bash(sqlite3 *) under `ask`, and ask outranks a
     command's allowed-tools pre-approval (deck precedence: deny > ask > allow).
     That prompt is the intended governance demo; in headless (-p) it errors
     instead, since the ask can't be answered.
     Careful: writing bang-backtick literally in prose, even in a comment,
     triggers the preprocessor — it broke this very file once. -->

Draft a JSON invoice payload — do NOT insert it into the database — for:

- subject: $0
- amount_cents: $1

Context (resolved before you read this):
- Today's date: !`date +%Y-%m-%d`
- Next free invoice id: !`sqlite3 "file:billing.db?mode=ro" "SELECT COALESCE(MAX(id),0)+1 FROM invoices"`
- Money rules: @src/billing/CLAUDE.md

Validate before drafting: amount_cents must be a positive integer — refuse
floats or negative values, citing the money rule. Output only the JSON payload
(id, subject, amount_cents, status: "open", issued_at) and one sentence on how
it would be inserted.
