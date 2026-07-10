#!/usr/bin/env python3
"""UserPromptSubmit guard — blocks prompts that paste a live-looking secret.

Contract (slide 12): `exit 2` blocks prompt processing and erases the prompt;
stderr explains why. `exit 0` lets the prompt through.
Test standalone:  .claude/hooks/prompt_guard.py < .claude/hooks/samples/prompt_with_secret.json
"""
import json
import re
import sys

SECRET_PATTERNS = [
    (r"AKIA[0-9A-Z]{16}", "AWS access key id"),
    (r"sk_live_[0-9a-zA-Z]{16,}", "Stripe live secret key"),
    (r"-----BEGIN (RSA |EC )?PRIVATE KEY-----", "private key material"),
]


def main() -> int:
    try:
        event = json.load(sys.stdin)
    except json.JSONDecodeError:
        print("BLOCKED by prompt_guard hook: malformed hook input (failing closed).", file=sys.stderr)
        return 2  # a security guard fails CLOSED on bad input
    prompt = event.get("prompt", "")
    for pattern, label in SECRET_PATTERNS:
        if re.search(pattern, prompt):
            print(
                f"BLOCKED by prompt_guard hook: the prompt contains what looks like "
                f"a {label}. Secrets must never enter the conversation "
                "(they would be stored in the transcript). Redact it and resend.",
                file=sys.stderr,
            )
            return 2  # exit 2 = block + erase the prompt
    return 0


if __name__ == "__main__":
    sys.exit(main())
