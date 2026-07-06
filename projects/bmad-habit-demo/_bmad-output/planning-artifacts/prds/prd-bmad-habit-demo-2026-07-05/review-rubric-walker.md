# PRD Quality Review — Personal Habit Tracker (bmad-habit-demo)

- **Reviewer:** rubric-walker
- **PRD:** `_bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md` (+ `addendum.md`)
- **Rubric:** `.claude/skills/bmad-prd/assets/prd-validation-checklist.md`
- **Stakes context honored:** personal-tool / pipeline-demo; ~5–8 page target intentional; EARS by stakeholder mandate; best-streak out of MVP by stakeholder decision; tech stack stakeholder-fixed (§9).

## Overall verdict

This is an unusually strong PRD for its stakes: it has a real thesis ("the streak is **correct** — recompute, don't adjust", §1), FRs whose consequences are genuinely testable, honest scope fences (Backfill "rejected, not deferred", §5), and counter-metrics that actually counterbalance something (§7). The one substantive risk sits at the exact point the product stakes its flagship claim: the near-midnight Check-in that UJ-1 and FR-7 promise to credit "to the date the user experienced" is, read literally, rejected by FR-10 as a Backfill, because the PRD never states that the Check-in request carries a client-supplied target date / reference time for the validation to honor. Resolve that one seam and this PRD is green-light quality for the downstream chain it feeds.

## Decision-readiness — strong

Decisions are stated as decisions, with what was given up named. "No Backfill — rejected, not deferred" (§5) is a model of the form — it even defines Backfill in the Glossary "only so the exclusion is unambiguous." The best-streak cut (§6.2) records the tension honestly: "the MVP scope fence wins over the phase-1 brainstorm's lean-yes," with a `[NOTE FOR PM]` naming it the "top revisit candidate" — that is a callout at a real tension, not a safe checkpoint. The no-delete decision (§4.1: "Archive is the removal affordance") comes with its reasoning (reversible, non-destructive, hence no warning modal).

The two Open Questions (§10) are genuinely open — the Undo API date-bounds question is a real design fork with a named owner (`bmad-architecture`) and an honest non-blocking claim. Nothing here reads as smoothed-to-neutral; the ethical stance in §5 ("no manufactured anxiety") is an actual position with product consequences (SM-C1).

No findings.

## Substance over theater — strong

No persona theater: there are no persona sheets at all — a JTBD block (§2.1) plus one named protagonist (Noa) across three journeys, each of which drives FRs (UJ-1 → FR-7/FR-15/FR-18; UJ-3 → FR-9). The Vision (§1) could not swap into a generic habit-app PRD: "Popular products get this wrong at exactly the moments that matter — near midnight, on a DST shift, after a flight east" is specific, earned differentiation, and it is followed by the design principle that delivers it.

NFRs carry product-specific bounds, not boilerplate: "renders within one second" (NFR-1), "400-class validation error … never a 5xx" (NFR-4), "no ambient `new Date()` in domain code" (NFR-5). The counter-metrics (SM-C1, SM-C2) are the opposite of metric theater — they explicitly forbid optimizing engagement and streak survival, and each names what it counterbalances. The addendum's psychology stance (Wordle, Duolingo, GitHub-streak precedents) reads as digested discovery, not decoration.

No findings.

## Strategic coherence — strong

The thesis is stated and bet on: streak *correctness* as the flagship, because "one wrongly broken streak and the user stops believing the tracker, and then stops using it" (§1). Prioritization follows the thesis, not ease: §4.3 (Streaks) carries 13 of 23 FRs, and the stakeholder-fixed story-shaping constraint (§6.1) forces Story 1.1 to be a streak vertical slice with the domain logic "fully unit-tested" — the riskiest claim is proven first. Success Metrics validate the thesis rather than activity: SM-1 is the edge-case matrix going green, not DAU. Counter-metrics exist and are substantive. MVP scope kind is coherent problem-solving scope, and §6.2's "absorbs every deferred item … without migration" states the architecture bet that makes the fence cheap to hold.

No findings.

## Done-ness clarity — adequate

This is the dimension the rubric says to be unforgiving on, and it is mostly exemplary: every FR is EARS-patterned with testable consequences, many of them sharp enough to be test names already ("create → check → streak 1 → check again → still 1", FR-8; "byte-identical … given the same Reference Time", FR-2; grayscale distinguishability, FR-23). The addendum's 20-row edge-case matrix maps rows to FR IDs — downstream story creation can lean on this hard.

But there is one seam, and it runs through the flagship.

### Findings

- **high** Near-midnight Check-in: FR-7/FR-13 vs FR-10 contradict unless the request carries the client's date (§4.2 FR-7, FR-10; §4.3 FR-13; §2.3 UJ-1) — UJ-1 and FR-7 promise "a tap at 23:59:58 client-time that reaches the server after midnight is credited to the date the user experienced." But FR-13 stamps "the Local Date computed **at that moment**" (server processing time in the client tz → the *new* day), and FR-10 rejects any "target date … before today in the supplied IANA Timezone" — which, evaluated at receipt, rejects UJ-1's exemplar tap as a Backfill. The addendum's wire format ("IANA timezone name + ISO `YYYY-MM-DD`") hints the client sends the target date, and the Assumptions Index trusts the client's clock, but the PRD never states that the Check-in request carries a client-computed target date / Reference Time, nor which clock FR-10's "today" is evaluated against. An implementer following FR-10/FR-13 literally would fail test-matrix row 1 — flagged there as the "top real-world failure mode." (The symmetric case — client clock slightly ahead → legitimate check-in rejected as future-dated — has the same root cause.) *Fix:* state explicitly that a Check-in carries the client-computed target Local Date (and/or client Reference Time), that FR-13 stamps the carried date, and that FR-10's "today" is evaluated against the client-supplied Reference Time under the trusted-client assumption — or add this to §10 Open Questions with owner `bmad-architecture`, as was done for the Undo bounds.
- **medium** Daily List row ordering unspecified (§4.1 FR-6) — FR-6 fixes each row's content but nothing anywhere (PRD or addendum) says what order rows appear in: creation order? At Risk floated to top? checked-in rows sunk? For a single-screen product whose "one behavior-changing moment" is the At Risk row, ordering is a real product decision an engineer will hit on day one. *Fix:* either specify the ordering rule as an FR-6 consequence, or explicitly delegate it to `bmad-ux` the way microcopy is delegated (§10 OQ-2).
- **low** Subjective tone clauses inside FRs (FR-15 "encouraging (never alarming) copy"; FR-16 "the zero is quiet") — untestable adjectives embedded in otherwise crisp EARS statements. Largely mitigated: tone is delegated to UX via OQ-2 and the addendum's UI section. *Fix:* move tone language out of the shall-clauses into the addendum's UX guidance, keeping the testable parts (same-number invariant, restart-action-first) as consequences.
- **low** Habit name bounds and duplicate-name policy unspecified (FR-1, FR-2) — empty/whitespace names are rejected, but there is no max length (the row layout is hardened for 4-digit streaks but not for a 300-character name) and nothing says whether two Habits may share a name. *Fix:* one consequence line on FR-1 (max length or explicit "no upper bound; UI truncates" + duplicates allowed/rejected).

## Scope honesty — strong

The Non-Goals section does real work: each entry carries its rationale ("the metric *is* the behavior, so there is no incentive to game it"), and the rejected/deferred distinction is drawn explicitly ("Backfill alone is rejected permanently", §5 vs §6.2). `[ASSUMPTION]` tags appear at genuine inferences (emoji as free text, no timezone override) and are indexed. Open-items density — 2 Open Questions, both non-blocking with owners, a handful of assumptions — is right for personal-tool stakes.

### Findings

- **low** Delete-habit exclusion lives only in §4.1 prose (§4.1, §5, §6.2) — "There is no delete in MVP" is stated in the Habit Management description, but delete appears in neither §5 Non-Goals nor §6.2's deferred list, so a reader of the scope sections alone would silently assume it exists — exactly what the `[NON-GOAL for MVP]` convention is for. It is also ambiguous whether delete is deferred or rejected (Archive-forever). *Fix:* one bullet in §5 or §6.2 classifying delete as deferred or rejected.

## Downstream usability — strong

This PRD explicitly feeds `bmad-ux`, `bmad-architecture`, and epic/story creation (§0), and it is built for extraction: the Glossary (§3) is enforced with a stated discipline rule, terms are used verbatim throughout (Habit, Completion, Check-in, Local Date, Reference Time all hold their exact senses across FRs, UJs, SMs), and the addendum is pre-sorted by downstream consumer with every bullet re-anchored to FR IDs. ID sequences are contiguous and unique (FR-1–23, UJ-1–3, SM-1–3 + SM-C1/C2, NFR-1–5); inline cross-references (FR-15→FR-18, FR-19→FR-11, Glossary→FR-14–17) all resolve; UJs have a named protagonist. External references (brief, brief addendum, concept pack) resolve on disk.

Minor validation-mapping slack is noted under Mechanical notes; nothing here impedes extraction.

No severity findings.

## Shape fit — strong

The shape matches the product and the stakes on every axis: capability-spec spine with deliberately light UJs ("Kept light per stakes", §2.3) for a single-operator tool; SMs framed as "verification gates, not analytics" (§7) rather than user-facing analytics theater; rigor concentrated where the demo's purpose lives (EARS FRs, edge-case matrix) per the stated builder's job (§2.1). The EARS density that would be over-formalization for an ordinary personal tool is stakeholder-mandated and is itself the artifact being demonstrated — correct fit, not costume. §9's fixed tech constraints stay within the mandate, and deeper implementation material (SQL uniqueness, endpoint shapes) is correctly quarantined in the addendum rather than smeared through FRs.

No findings.

## Mechanical notes

- **SM-1 validation span mismatch (§7):** SM-1 claims the edge-case matrix "Validates FR-8 – FR-22," but matrix rows also verify FR-3/FR-4 (row 12) and FR-7 (row 1). Widen the span or trim the claim.
- **Assumptions Index roundtrip is one-directional (§11):** the two inline `[ASSUMPTION]` tags (FR-1, §4.3 Notes) are indexed, but several index entries have no inline anchor at all — "UI copy is English-only for MVP" appears nowhere in the body, and the stakes/usage-pattern entries are cited only as carried-from-brief. Harmless at these stakes, but the roundtrip convention is broken in the index→inline direction.
- Glossary discipline holds under drift-checking: lowercase "checkins" in API paths and "completions table" in the addendum's data-model section are code-context usages, not synonym drift.
- Cross-document references (`brief-bmad-habit-demo-2026-07-05/`, `demo-run/inputs/concept.md`) verified present on disk.
- Frontmatter `status: draft` — expected to flip at finalize; noting so it isn't forgotten.
