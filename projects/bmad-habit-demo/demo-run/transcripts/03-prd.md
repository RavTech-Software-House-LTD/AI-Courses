# 03-prd

## Command
```
claude -p @demo-run/inputs/prompts/03-prd.md --permission-mode acceptEdits --allowedTools Bash(uv:*)
```

## Driving prompt

Use the bmad-prd skill in HEADLESS mode, intent=create. This is a non-interactive runner — do not ask questions; resolve ambiguity from the inputs below or halt blocked with a reason.

Inputs:

- Product brief: _bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/brief.md (with addendum.md alongside — its state machine and edge-case matrix are meant to become functional requirements).
- Open question carried from the brief: best-streak display was recommended by the phase-1 brainstorm but excluded by the MVP scope fence. Stakeholder decision for the PRD: keep it OUT of MVP (Future Work) — the fence wins.
- Product concept (original stakeholder input): demo-run/inputs/concept.md

Requirements-writing guidance (stakeholder mandate):

- Write the functional requirements in EARS notation (Easy Approach to Requirements Syntax). Use the five EARS patterns where each naturally applies: ubiquitous ("The system shall..."), event-driven ("When <trigger>, the system shall..."), state-driven ("While <state>, the system shall..."), optional-feature ("Where <feature>, the system shall..."), and complex/unwanted-behavior combinations.
- The streaks requirements must explicitly cover: timezone day-boundary handling (IANA timezone as an explicit parameter), missed-day streak reset, at-risk state (completed yesterday, not yet today), and same-day idempotency.
- Keep the PRD scoped to the MVP fence in the concept pack (habit CRUD, daily check-in, streaks). List everything else under future/out-of-scope.

## Output

**PRD created and finalized.** The headless run completed the full bmad-prd pipeline: draft → 3 input reconciliations → rubric-walker reviewer gate → triage (14 findings, all fixed) → editorial polish → close. The PRD is at `_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md` with `status: final`.

**What was produced:**
- **prd.md** — 23 functional requirements in EARS notation across three features (Habit Management, Daily Check-in & Undo, Streaks), each tagged with its EARS pattern; all five patterns used where they naturally fit. The mandated streak coverage is explicit: IANA-timezone day boundaries (FR-12), missed-day reset (FR-16), at-risk state (FR-15), same-day idempotency (FR-8). Best-streak is out of MVP per the stakeholder decision, listed in §6.2 with a `[NOTE FOR PM]` revisit flag. Plus glossary, 3 user journeys, 5 cross-cutting NFRs, counter-metrics, 3 open questions, and an assumptions index.
- **addendum.md** — the downstream depth: data model & API shape for architecture, the 20-case edge-test matrix re-anchored to FR IDs for the Story 1.1 test plan, UI visual vocabulary and microcopy for UX, and the motivation/psychology stance.
- **Audit trail** — `.memlog.md` (21 entries), 3 reconciliation reports, and the rubric review, all in the workspace.

**The one finding worth knowing about:** the reviewer gate caught a real high-severity contradiction — FR-7 promised that a 23:59:58 tap arriving server-side after midnight credits the day the user experienced, but the backfill-rejection rule as first drafted would have rejected exactly that request. Resolution (consistent with the brief's trusted-client stance and its wire format): the Check-in request explicitly carries the client-computed date, and FR-10 now defines a two-date validation window — today or yesterday accepted (yesterday exists solely for the midnight race), future dates and anything older rejected. The residual loophole (a crafted yesterday-dated request) is documented in the Assumptions Index as part of the already-accepted trusted-client risk.

Suggested next step in the pipeline: `bmad-ux` or `bmad-architecture`, both of which have named handoffs waiting in the PRD (Open Questions 2–3 for UX; Open Question 1 and the addendum's data-model section for architecture).

```json
{
  "status": "complete",
  "intent": "create",
  "prd": "_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md",
  "addendum": "_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/addendum.md",
  "memlog": "_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/.memlog.md",
  "open_questions": [
    "OQ-1: Undo API date bounds — accept any Local Date or reject non-today/non-race-window dates (owner: bmad-architecture; non-blocking)",
    "OQ-2: Final microcopy wording and tone for the four streak states (owner: bmad-ux; non-blocking)",
    "OQ-3: Daily List row ordering — stable creation order assumed; At-Risk-first sorting is a UX call (owner: bmad-ux; non-blocking)"
  ],
  "assumptions": [
    "Stakes are personal-tool/pipeline-demo, not commercial launch (carried from brief)",
    "Emoji is a free-text optional field; no emoji-picker UI in MVP",
    "Duplicate Habit names allowed; practical max name length enforced, exact limit owned by architecture",
    "Daily List rows in stable creation order for MVP",
    "No manual timezone override UI; client-detected IANA Timezone always used",
    "Client clock, timezone, and supplied Local Date are trusted (accepted risk, incl. crafted yesterday-dated Check-ins within FR-10's race window)",
    "UI copy is English-only for MVP"
  ]
}
```
