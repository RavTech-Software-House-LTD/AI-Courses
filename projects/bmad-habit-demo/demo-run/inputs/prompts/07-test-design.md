Use the bmad-testarch-test-design skill. Run fully autonomously: this is a non-interactive runner — whenever the workflow presents a menu, elicitation option, or confirmation, choose the recommended/default option and continue; never wait for user input.

Scope:

- Focus on Epic 1 (the streaks vertical slice) from the epics document under _bmad-output/planning-artifacts/ (discover exact filename), with the PRD and architecture as context.
- Risk emphasis (stakeholder priorities): timezone day-boundary correctness (IANA tz as explicit parameter), missed-day streak reset, same-day idempotency, DST transitions, and the client-clock-vs-server-clock question.
- The architecture pins an injectable clock for the streak domain logic — the test design should exploit it for deterministic unit tests.
