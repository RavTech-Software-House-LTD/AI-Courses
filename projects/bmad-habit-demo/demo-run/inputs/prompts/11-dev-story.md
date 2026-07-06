Use the bmad-dev-story skill. Run fully autonomously: this is a non-interactive runner — never wait for user input; on any decision point choose the option that keeps the story moving.

Implement Story 1.1 (the streaks vertical slice including scaffold) from its story file: _bmad-output/implementation-artifacts/1-1-streak-core-vertical-slice-with-project-scaffold.md (tracked in sprint-status.yaml as ready-for-dev).

Execution mandate:

- Follow the story tasks in order; implement the code in this repo (npm workspaces: api/ + web/ per the architecture).
- Run the tests and iterate until the full suite is green (`npm test`). Do not mark the story done with failing or skipped tests.
- Keep the streak domain logic pure and deterministic: injectable clock + explicit IANA timezone parameter, no direct `new Date()` in domain code.
- Update the story file's task checkboxes, Dev Agent Record, and File List as you go, and set the story status when complete.
