# 08-readiness

## Command
```
claude -p @demo-run/inputs/prompts/08-readiness.md --permission-mode acceptEdits --allowedTools Bash(uv:*)
```

## Driving prompt

Use the bmad-check-implementation-readiness skill. Run fully autonomously: this is a non-interactive runner — whenever the workflow presents a menu, elicitation option, or confirmation, choose the recommended/default option and continue; never wait for user input.

Assess implementation readiness for the bmad-habit-demo project using all planning artifacts under _bmad-output/planning-artifacts/ and the test design under _bmad-output/test-artifacts/ (discover exact filenames): product brief, PRD, UX spec, architecture, epics & stories, test design.

## Output

Warning: no stdin data received in 3s, proceeding without it. If piping from a slow command, redirect stdin explicitly: < /dev/null to skip, or wait longer.
The workflow is complete. The resolved `workflow.on_complete` was empty, so there's no custom post-completion step to run. The report is saved and durable.

`★ Insight ─────────────────────────────────────`
**Why this assessment leaned on the reconcile-* files instead of re-reading the brief.** In a chained planning pipeline (brief → PRD → UX → arch → epics → tests), each stage should *prove* it carried its input forward. The `reconcile-brief.md` artifacts are that proof. Reading them told me brief-coverage was already audited (zero contradictions, 3 low gaps) far faster than re-extracting requirements from the brief — and at the correct altitude for a readiness check whose critical chain is PRD→epics→tests.

**The most valuable finding wasn't a defect — it was a resolved trace.** Two upstream brief gaps (deprecated-tz behavior, break-rule discoverability) were *closed downstream* by AD-7 and AC 1.4.2. Surfacing "an ambiguity was raised early and pinned later" is exactly what a traceability review exists to confirm; it's stronger evidence of readiness than the absence of any gap ever.
`─────────────────────────────────────────────────`

## Implementation Readiness Assessment — Complete

**Report:** `_bmad-output/planning-artifacts/implementation-readiness-report-2026-07-05.md`

**Status: ✅ READY — with 3 advisory (non-blocking) items**

I ran all six workflow steps autonomously (choosing the recommended/Continue option at each gate), assessing all six named artifacts: product brief, PRD (+addendum), UX (EXPERIENCE + DESIGN), Architecture spine, epics & stories, and the Epic 1 test design.

**Every blocking check is clean:**
| Gate | Result |
|------|--------|
| Required docs present, no duplicates | ✅ |
| PRD FR coverage | ✅ 23/23 (100%) |
| PRD NFR coverage | ✅ 5/5 (100%) |
| Orphan requirements | ✅ 0 |
| UX ↔ PRD ↔ Architecture alignment; open questions resolved | ✅ OQ-1→AD-6, OQ-2/3→UX |
| Forward story dependencies | ✅ none (strictly backward 1.1←1.2←1.3←1.4) |
| Technical-milestone epic / stranded API-only FR | ✅ none |
| ACs testable | ✅ every AC → ≥1 test ID (independently confirmed by the test design) |

**Findings: 0 critical, 0 major, 3 minor (advisory)** — resolve during the build, not before starting:
1. **Story 1.1 is oversized** (11 ACs, ~60% of test effort) — track as sub-tasks or optionally split 1.1a/1.1b.
2. **NFR-1 recompute-latency threshold is unquantified** — pin a budget or explicitly accept manual-only validation before the nfr-assess gate.
3. **Test design is Draft/unapproved** — get PM/Tech-Lead/QA sign-off before treating the P0 set as the hard release gate.

**Recommended next step:** proceed to Story 1.1 (streak vertical slice + scaffold); the architecture's Structural Seed is its checklist. Consider running `*atdd` to scaffold the score-9 near-midnight P0 pins first.

This was an unusually strong planning set — the artifacts cross-reference each other, share the PRD glossary verbatim, and resolve every open question downstream, which is why the assessment came back READY with only minor advisories.

Two notes on this environment: the BMad `resolve_customization.py` script required an approval this non-interactive runner couldn't grant, so I used the skill's documented fallback (reading the customization TOMLs directly — there were no overrides). And the final step's optional "invoke bmad-help" hand-off is a next-step navigator; since your deliverable (the readiness report) is complete and saved, I stopped here rather than chain into another menu-driven skill.
