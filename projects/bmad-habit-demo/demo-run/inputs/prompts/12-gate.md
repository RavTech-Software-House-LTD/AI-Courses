Use the bmad-testarch-trace skill. Run fully autonomously: this is a non-interactive runner — whenever the workflow presents a menu, elicitation option, or confirmation, choose the recommended/default option and continue; never wait for user input.

Scope (important): produce the traceability matrix and quality-gate decision for Story 1.1 ONLY — the implemented streaks vertical slice. Later stories in the epic are intentionally not yet implemented; do not count them against this gate.

Inputs to discover: the Story 1.1 file under _bmad-output/implementation-artifacts/stories/, the Epic-1 test design under _bmad-output/test-artifacts/test-design/, the PRD's streak requirements, and the implemented code + tests in api/ and web/. Gate output goes to _bmad-output/test-artifacts/traceability/ per config. An honest CONCERNS verdict is acceptable — do not soften findings to reach PASS.
