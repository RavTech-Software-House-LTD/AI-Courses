Use the bmad-prd skill in HEADLESS mode, intent=create. This is a non-interactive runner — do not ask questions; resolve ambiguity from the inputs below or halt blocked with a reason.

Inputs:

- Product brief: _bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/brief.md (with addendum.md alongside — its state machine and edge-case matrix are meant to become functional requirements).
- Open question carried from the brief: best-streak display was recommended by the phase-1 brainstorm but excluded by the MVP scope fence. Stakeholder decision for the PRD: keep it OUT of MVP (Future Work) — the fence wins.
- Product concept (original stakeholder input): demo-run/inputs/concept.md

Requirements-writing guidance (stakeholder mandate):

- Write the functional requirements in EARS notation (Easy Approach to Requirements Syntax). Use the five EARS patterns where each naturally applies: ubiquitous ("The system shall..."), event-driven ("When <trigger>, the system shall..."), state-driven ("While <state>, the system shall..."), optional-feature ("Where <feature>, the system shall..."), and complex/unwanted-behavior combinations.
- The streaks requirements must explicitly cover: timezone day-boundary handling (IANA timezone as an explicit parameter), missed-day streak reset, at-risk state (completed yesterday, not yet today), and same-day idempotency.
- Keep the PRD scoped to the MVP fence in the concept pack (habit CRUD, daily check-in, streaks). List everything else under future/out-of-scope.
