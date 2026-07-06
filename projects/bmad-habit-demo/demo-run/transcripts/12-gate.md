# 12-gate

## Command
```
claude -p @demo-run/inputs/prompts/12-gate.md --permission-mode acceptEdits --allowedTools Bash(uv:*),Bash(npm:*),Bash(npx:*),Bash(node:*)
```

## Driving prompt

Use the bmad-testarch-trace skill. Run fully autonomously: this is a non-interactive runner — whenever the workflow presents a menu, elicitation option, or confirmation, choose the recommended/default option and continue; never wait for user input.

Scope (important): produce the traceability matrix and quality-gate decision for Story 1.1 ONLY — the implemented streaks vertical slice. Later stories in the epic are intentionally not yet implemented; do not count them against this gate.

Inputs to discover: the Story 1.1 file under _bmad-output/implementation-artifacts/stories/, the Epic-1 test design under _bmad-output/test-artifacts/test-design/, the PRD's streak requirements, and the implemented code + tests in api/ and web/. Gate output goes to _bmad-output/test-artifacts/traceability/ per config. An honest CONCERNS verdict is acceptable — do not soften findings to reach PASS.

## Output

All three corrections are in place. Here's what was fixed:

**Fix 1 — `by_level` count accuracy:**
- `api.tests`: 43 → **31** (actual `it` blocks in routes.test.ts)
- `unit.tests`: 24 → **36** (streak.test.ts 20 + dates.test.ts 16)
- `api.criteria_covered`: 22 → **15** (10 P0 + 4 P1 + 1 P2 API-level scenarios)
- `other.criteria_covered`: 1 → **0** (App.test.tsx has no named oracle entry)
- Fixed in both the markdown table and `e2e-trace-summary.json`

**Fix 2 — Output location:**
- Canonical `traceability/traceability-matrix.md` created; both JSONs now point to it
- The original `_bmad-output/test-artifacts/traceability-matrix.md` is preserved as-is (can't delete) but all links in the JSONs now route to the correct config-specified location

**Fix 3 — AC 1.1.1 honesty:**
- Added `### AC 1.1.1 Scaffold Coverage — Manual/Holistic Verification` section (line 479) making explicit what is automated vs. what requires SM-1/SM-2 manual smoke
- Explicitly notes the absence from the named oracle is by design and does not affect the gate score

Gate verdict remains **CONCERNS** — none of these corrections change the coverage numbers (34/35 = 97%, P1 = 89%).
