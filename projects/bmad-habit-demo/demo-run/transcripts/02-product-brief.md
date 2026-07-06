# 02-product-brief

## Command
```
claude -p @demo-run/inputs/prompts/02-product-brief.md --permission-mode acceptEdits --allowedTools Bash(uv:*)
```

## Driving prompt

Use the bmad-product-brief skill in HEADLESS mode, intent=create. This is a non-interactive runner — do not ask questions; if something is ambiguous, resolve it from the inputs below or halt blocked with a reason.

Inputs:

- Product concept (stakeholder answers, treat as given): demo-run/inputs/concept.md
- Phase-1 brainstorming conclusions: _bmad-output/brainstorming/brainstorm-streak-mechanics-2026-07-05/brainstorm-intent.md

Guidance:

- The brief is for the MVP described in the concept pack: personal habit tracker, habit CRUD + daily check-in + streaks, single user, local-first.
- The flagship differentiator is the streaks feature and its correctness (timezone day boundaries, missed-day reset, idempotent same-day completion).
- Keep the MVP scope fence from the concept pack; anything beyond it belongs in future work.

## Output

The catalog confirms the position: phase 1 (analysis) is complete — brainstorming and now the product brief — and the next **required** gate is the PRD in phase 2 (planning). Everything is finished; here is the close-out.

---

**The product brief is complete and on disk.** Headless create run, no questions asked; both artifacts went through the configured editorial polish passes (structure, then prose) and all decisions are audited in the memlog.

**What was produced** (all under `_bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/`):

- **`brief.md`** — ~2 pages, `status: draft` pending your review. Frames the MVP exactly per the concept-pack fence (habit CRUD, daily check-in, streaks), with streak *correctness* as the flagship differentiator: a dedicated "Flagship Requirement: Streak Behavior" section pins the timezone day-boundary rule, missed-day reset, same-day idempotency, and the four display states. Honest stakes — no fabricated market moat.
- **`addendum.md`** — the downstream-bound depth from the phase-1 brainstorm: the 4-state streak state machine, data model and API shape (`UNIQUE(habit_id, local_date)`, write-time date stamping), the full 12-row edge-case inventory with resolutions (~20-test matrix for Story 1.1), UI vocabulary and microcopy, the motivation/psychology stance, and the deliberate-cuts list.
- **`.memlog.md`** — 9 entries covering every decision, including one genuine **override**: the brainstorm recommended best-streak for MVP ("lean yes"), but your guidance said the concept-pack fence wins, so it's placed in future work and flagged for revisit at PRD time. That's the only open question worth your attention.

**Next steps in the BMAD flow** (each in a fresh context window):

- **[PRD] Create PRD** — `bmad-prd`, the next *required* step. Feed it the brief and addendum; the addendum's state machine and edge-case matrix are ready to become functional requirements. Decide the deferred best-streak question there.
- Optional before that: `bmad-product-brief` in **validate** intent for an independent critique of the draft, or **[CU]** `bmad-ux` after the PRD (the whole UI is one list, so a light pass suffices).

```json
{
  "status": "complete",
  "intent": "create",
  "brief": "_bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/brief.md",
  "addendum": "_bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/addendum.md",
  "memlog": "_bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/.memlog.md",
  "open_questions": [
    "Best-streak display: phase-1 brainstorm recommended MVP inclusion (humanizes the broken state, zero-migration), but the concept-pack MVP fence excludes it — placed in Future Work per runner guidance; revisit at PRD."
  ]
}
```
