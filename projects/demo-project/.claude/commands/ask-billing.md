---
description: Answer a natural-language question about billing data via the billing-data MCP server.
argument-hint: "<question>"
---
<!-- Why a COMMAND: a one-line repeatable invocation with no procedure to teach.
     It rides on the billing-data MCP server for its actual capability —
     command = trigger, MCP = tool surface. -->

Answer this question about our billing data:

$ARGUMENTS

Rules:
- Use ONLY the billing-data MCP tools (get_subscription, list_invoices,
  revenue_summary, describe_schema). Do NOT use the generic billing-db server
  or raw SQL — least privilege applies to you too.
- Report money as Decimal strings from the tools' *_display fields (e.g. "45.00"),
  never as floats.
- If the tools cannot answer the question, say what's missing — don't guess.
