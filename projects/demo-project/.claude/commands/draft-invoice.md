---
description: Draft (never insert) a JSON invoice payload for a tenant, following the repo money rules.
argument-hint: "<subject> <amount_cents>"
allowed-tools: Bash(date *), Bash(sqlite3 *)
---
<!-- Positional args are 0-BASED: $0 = first arg, $1 = second ($N is shorthand
     for $ARGUMENTS[N]). The bang-backtick line below runs at prompt-expansion
     time (BEFORE Claude sees this prompt, before any assistant turn exists);
     its output is pasted in place. Prompt-expansion bash has no channel to ask
     a human anything, so it can only carry `allow`-listed commands — `date`
     has no ask rule, so it resolves silently.
     `sqlite3` is deliberately NOT run via bang-backtick: settings.json lists
     Bash(sqlite3 *) under `ask`, and ask-gated commands need a human to answer
     a prompt. Prompt-expansion happens before any assistant turn, so it fails
     closed with a permission error instead of prompting — confirmed in both
     the VS Code extension and a plain interactive terminal, not just headless
     (-p). Only a live Bash tool call made DURING Claude's own turn can trigger
     the interactive ask/allow dialog — that's why the invoice-id lookup below
     is a turn-time instruction instead of a bang-backtick line, and it's the
     actual governance demo (deck precedence: deny > ask > allow still applies
     — allowed-tools pre-approval doesn't downgrade an ask rule either way).
     Careful: writing bang-backtick literally in prose, even in a comment,
     triggers the preprocessor — it broke this very file once. -->

Draft a JSON invoice payload — do NOT insert it into the database — for:

- subject: $0
- amount_cents: $1

Context (resolved before you read this):
- Today's date: !`date +%Y-%m-%d`
- Money rules: @src/billing/CLAUDE.md

Before drafting, look up the next free invoice id yourself: run
`sqlite3 "file:billing.db?mode=ro" "SELECT COALESCE(MAX(id),0)+1 FROM invoices"`
as your own Bash tool call — this is `ask`-gated in settings.json, so approve
it when the permission prompt appears.

Validate before drafting: amount_cents must be a positive integer — refuse
floats or negative values, citing the money rule. Output only the JSON payload
(id, subject, amount_cents, status: "open", issued_at) and one sentence on how
it would be inserted.
