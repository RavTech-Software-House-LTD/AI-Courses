# 06-epics

## Command
```
claude -p @demo-run/inputs/prompts/06-epics.md --permission-mode acceptEdits --allowedTools Bash(uv:*)
```

## Driving prompt

Use the bmad-create-epics-and-stories skill. Run fully autonomously: this is a non-interactive runner — whenever the workflow presents a menu, elicitation option, or confirmation, choose the recommended/default option and continue; never wait for user input.

Inputs:

- PRD: _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md (+ addendum.md)
- Architecture: the ARCHITECTURE-SPINE.md under _bmad-output/planning-artifacts/architecture/ (discover the run folder)
- UX spec: _bmad-output/planning-artifacts/ux-designs/ux-bmad-habit-demo-2026-07-05/EXPERIENCE.md + DESIGN.md

Story-shaping mandate (stakeholder decision, from demo-run/inputs/concept.md):

- Story 1.1 must be a vertical slice of the streaks feature end-to-end INCLUDING the minimal project scaffold (npm workspaces, Vite React app, Express API, SQLite schema, Vitest setup): mark a habit done today via the API and see the correct current streak, with the streak domain logic fully unit-tested (timezone day-boundary, missed-day reset, same-day idempotency cases).
- Subsequent stories build habit CRUD, the check-in UI with undo, and streak display states.
- Keep the epic/story count honest for an MVP this size — do not pad.

## Output

**BMAD Help — where you are and what's next**

**Where you are:** BMad Method module, end of phase **3-solutioning**. Completed: brief → PRD (+addendum) → UX spines → architecture spine → **epics & stories** (just now, all validations green). That was the last authoring artifact of the solutioning phase.

**Next required step:**

- **[IR] Check Implementation Readiness** — `bmad-check-implementation-readiness` — validates that PRD, UX, Architecture, and Epics/Stories are complete and mutually aligned before implementation begins. It's the required gate closing phase 3; it directly follows `bmad-create-epics-and-stories` in the catalog. Produces a readiness report in `_bmad-output/planning-artifacts/`.

**After that (phase 4-implementation, in order):**

- **[SP] Sprint Planning** — `bmad-sprint-planning` (required) — turns epics.md into the sprint status plan the implementation agents follow.
- **[CS] Create Story** → **[VS] Validate Story** → **[DS] Dev Story** → **[CR] Code Review** — the per-story cycle, starting with Story 1.1.

**Optional before implementation:**

- **[TD] Test Design** — `bmad-testarch-test-design` — risk-based test planning (3-solutioning, optional). Arguably lightweight here since the PRD addendum already carries the ~20-case edge matrix and the spine pins the test conventions.

Recommendation: run `bmad-check-implementation-readiness` in a fresh context window as the next demo phase.

---

**Turn summary — epics & stories workflow complete.**

The `bmad-create-epics-and-stories` workflow ran end-to-end autonomously through all four steps (prerequisites/extraction → epic design → story generation → final validation). The deliverable is **`_bmad-output/planning-artifacts/epics.md`** (frontmatter `stepsCompleted: [1, 2, 3, 4]`, all five input documents recorded).

What it contains:

- **Requirements inventory** — all 23 EARS FRs, 5 NFRs, the architecture's 17 ADs distilled into additional requirements, and 14 UX design requirements extracted from the two UX spines.
- **1 epic, 4 stories** — deliberately unpadded per your mandate, with the single-epic rationale recorded (one screen, five routes, two tables; a split would churn the same files):
  - **1.1 Streak Core Vertical Slice with Project Scaffold** — the stakeholder-mandated slice: npm-workspaces scaffold, SQLite schema, pure `computeStreak` domain with the ~20-case matrix (timezone day-boundary, missed-day reset, same-day idempotency, DST/leap/year edges), check-in/undo/create/list APIs, error contract, injected clock. 11 ACs.
  - **1.2 Manage Habits on the Daily List** — PATCH semantics + the full list UI shell (tokens, header, composer, row-menu, archived-disclosure, empty state). 9 ACs.
  - **1.3 One-Tap Check-in and Undo** — row toggle, `completedToday`-verbatim undo, failure/visibility-refetch behavior, accessible toggle semantics. 7 ACs.
  - **1.4 Streak States You Can Read at a Glance** — four-state visual vocabulary, microcopy registry, grayscale legibility, accessibility floor. 7 ACs.
- **Coverage map** — every FR/NFR/UX-DR traced to specific stories; final validation confirmed no gaps and no forward dependencies.

One note: the `resolve_customization.py` script couldn't run (needs shell approval unavailable in this session), so I resolved the customization manually per the skill's documented fallback — no overrides existed, defaults applied, `on_complete` empty. Nothing was committed; the working tree has the new `epics.md` plus your pre-existing `demo-run/` changes ready for your phase-4 commit.
