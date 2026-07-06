---
review: rubric-walker
target: ../ARCHITECTURE-SPINE.md
reviewed: 2026-07-05
sources-consulted:
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/addendum.md
  - _bmad-output/planning-artifacts/ux-designs/ux-bmad-habit-demo-2026-07-05/EXPERIENCE.md
  - _bmad-output/planning-artifacts/ux-designs/ux-bmad-habit-demo-2026-07-05/DESIGN.md
  - demo-run/inputs/concept.md
---

# Rubric Walk — ARCHITECTURE-SPINE.md (bmad-habit-demo)

**VERDICT: REVISE BEFORE EPICS/STORIES.** One critical gap (client-side Local Date derivation is unpinned and contradicted by the spine's own rules) and one high gap (endpoint inventory not enumerated). Everything else is a strong spine: decisions are enforceable, the deferred list is clean, the stack claims verify, capability coverage is complete, and the document is genuinely lean. Fixing the critical + high findings is roughly ten lines of edits.

---

## Findings

### Critical

#### C1 — Client-side Local Date derivation is unpinned, and the spine's own rules forbid the only place it can live

**Spine location:** Design Paradigm (¶1, "computes nothing"); AD-11 ("**All** date/timezone handling lives in `api/src/domain/dates.ts`"); Structural Seed (`web/src/api` — "also detects the IANA timezone (Intl)").

The client *must* compute today's `YYYY-MM-DD` in the detected timezone in at least three places:

1. the `date` field on `POST …/checkins` (FR-7: "the Check-in request carries the client-computed target Local Date");
2. the `:date` on `DELETE …/checkins/:date` (FR-9: undo deletes by explicit date; `HabitRow` carries no completion date, so the client derives "today" itself);
3. the header's "Today + current Local Date" (EXPERIENCE.md Information Architecture — a named trust affordance).

The spine says the web client "computes nothing," and AD-11 assigns *all* date handling to a server-only module the client cannot import at runtime (AD-13 allows type-only imports). So the one date computation the client is required to perform is left with no rule at all. Two independently built units diverge immediately — and in the worst way: a builder who writes `new Date().toISOString().slice(0,10)` gets the **UTC** date, which near midnight differs from the local date yet still falls inside AD-6's two-date window. The server accepts it silently and credits the wrong day. That is exactly addendum edge case #1 ("top real-world failure mode — prioritize"), and no server-side test can catch it because the wire request is well-formed. The flagship correctness story has an unguarded hole at its origin point.

**Suggested fix:** Add an AD (or extend AD-11 with a client clause): exactly one function in `web/src/api` derives the client Local Date, via `Intl.DateTimeFormat` with the explicitly passed detected `timeZone` (e.g. the `en-CA` `YYYY-MM-DD` formatting trick); `toISOString()`/`getUTC*`-based date derivation is forbidden in `web/`; the header, check-in body, and undo path all call this one function; pin it with a web unit test at a near-midnight instant in a non-UTC zone. Reword the paradigm sentence to "the client renders server truth; its only computation is stamping `(date, timezone)` onto requests," and scope AD-11's "all date handling" claim to the server.

### High

#### H1 — Endpoint inventory is not pinned; archive/unarchive wire mechanism is wide open

**Spine location:** AD-8 (Wire contract); AD-7 (mentions PATCH in passing); Structural Seed sequence diagram (shows only `POST …/checkins`).

AD-8 pins the response shape and AD-7 pins where `timezone` travels per verb, but the spine never enumerates the routes. Create (`POST /api/habits`?) and rename (`PATCH /api/habits/:id`?) are guessable from the REST-plural convention and the stray PATCH mention — but archive/unarchive has two equally idiomatic encodings: `PATCH /api/habits/:id { archived: true|false }` vs. `POST /api/habits/:id/archive` + `/unarchive`. An API story and a client story built independently can pick differently and fail at integration. This is the exact "per-endpoint drift" failure AD-8 claims to prevent, one level up from response shapes.

**Suggested fix:** Add a five-row route table to AD-8 — method, path, request fields (including timezone placement per AD-7), response (always `HabitRow` per the existing rule). E.g.: `POST /api/habits {name, emoji?, timezone}` · `PATCH /api/habits/:id {name?, emoji?, archived?, timezone}` (archive/unarchive = `archived` flag, no verb endpoints) · `GET /api/habits?timezone=` · `POST /api/habits/:id/checkins {date, timezone}` · `DELETE /api/habits/:id/checkins/:date?timezone=`.

### Medium

#### M1 — Schema bootstrap is unspecified (data-lifecycle dimension partially silent)

**Spine location:** Deferred ("Migration tooling — deliberately absent"); Structural Seed (`api/src/db` — "schema + repository"); AD-12.

"No migration tooling" is decided, but *how schema v1 comes into existence* is not: idempotent `CREATE TABLE IF NOT EXISTS` DDL at db-open in the composition root? A separate init script the root `dev` script runs? Who creates `api/data/` on first run? Story 1.1 is mandated to include the SQLite schema in its scaffold, so this is the first question its builder hits, and two builders answer it differently. Note also that a real schema decision (`ON DELETE CASCADE`) currently lives only inside a Deferred bullet — a reader building the schema from the ADs and seed would miss it.

**Suggested fix:** One line in AD-12 or the seed: "The db module applies idempotent DDL (`CREATE TABLE IF NOT EXISTS`, including `UNIQUE(habit_id, local_date)` and `ON DELETE CASCADE`) when opening the database; it creates the data directory if absent. No separate init step." Optionally add a one-liner closing the rest of the lifecycle dimension: backup/restore = copy the single file (explicit non-feature otherwise).

#### M2 — AD-7's enforcement can 400 a legitimately auto-detected timezone under ICU/CLDR skew, and the resulting UX is undefined

**Spine location:** AD-7; AD-9 / Consistency Conventions (client maps codes to the UX microcopy registry).

Validation is membership in the *server's* `Intl.supportedValuesOf('timeZone')`, while the value is produced by the *browser's* `Intl.DateTimeFormat().resolvedOptions().timeZone`. These are two different ICU/CLDR snapshots; the canonical-name migrations of recent years (`Asia/Calcutta` → `Asia/Kolkata` class) mean an older browser can resolve a name a newer Node list no longer carries, or vice versa. FR-22 fixes the reject-aliases behavior, so the spine rightly doesn't relitigate — but the consequence is severe here: AD-7 also fixes "no settings surface," so a user whose auto-detected zone is rejected gets `400 INVALID_TIMEZONE` on *every* request, and the EXPERIENCE microcopy registry has no string for it (only `error.server`). The app bricks with no recovery path and no decided presentation. Two client builders will invent different handling.

**Suggested fix:** (a) Record the skew as an accepted risk next to the PRD's trusted-client risk, naming the mitigation trigger (a real occurrence). (b) Pin the client behavior: `INVALID_TIMEZONE` on the initial GET renders the existing error-state (it is honest — nothing will work), which requires only a sentence in the spine, not new UX. (c) Extend the pinned unit test in AD-7 to assert both directions: canonical accepted, alias rejected.

#### M3 — 5xx shape and unknown-failure client mapping are undefined

**Spine location:** AD-9 (Error contract); Consistency Conventions (Error shape row).

AD-9 fixes 400/404 and bans *input-driven* 5xx, but a genuine fault (a bug, disk I/O failure on the SQLite file) will still produce a 500 — and its body shape is undecided, so one builder ships Express's default HTML error page while another ships JSON. Correspondingly, the client rule "maps codes to the UX microcopy registry" doesn't say what happens for a non-2xx with no recognized code. EXPERIENCE's "Write fails" state implies `error.server`, but that inference is exactly the kind of thing the spine exists to pin.

**Suggested fix:** Two lines in AD-9: "A terminal Express error handler returns `500 { error: { code: 'INTERNAL', message } }` — the shape is universal. The client treats any failure it cannot map to a known code (network error, 5xx, unknown code) as `error.server`."

### Low

#### L1 — `INVALID_DATE` vs `DATE_OUT_OF_WINDOW` boundary unstated

**Spine location:** AD-9 (code set) vs AD-6 (window rule names only `DATE_OUT_OF_WINDOW`).
`INVALID_DATE` appears in the fixed code set but no rule says when it fires. The intended split (malformed/non-`YYYY-MM-DD`/non-calendar date → `INVALID_DATE`; well-formed but outside today/yesterday → `DATE_OUT_OF_WINDOW`) is guessable — pin it with one clause in AD-9 so the two error paths don't swap between builders.

#### L2 — Name-length unit ambiguous in AD-15

**Spine location:** AD-15. `name` is "1–100 characters after trim" while `emoji` is precisely "≤ 16 UTF-16 code units." "Characters" could be read as code units (`.length`) or graphemes. Pin name to UTF-16 code units for symmetry — one word.

#### L3 — Success status codes not pinned

**Spine location:** AD-8; sequence diagram (shows `200` for check-in). Create-habit could plausibly return 201; the diagram implies 200 elsewhere. One convention-table line ("all successes → 200 + HabitRow") removes the drift.

#### L4 — Capability map places FR-13 under "Streak computation"

**Spine location:** Capability → Architecture Map, row 3 (FR-11–FR-19 range). FR-13 (write-time date stamping) is implemented on the write path under AD-5/AD-12, not in `streak.ts`. Cosmetic: list FR-13 in the Check-in & Undo row (its governing ADs are already right there).

---

## Rubric Walk (item by item)

1. **Fixes the real divergence points; misses none?** Mostly. The AD set is well-chosen — OQ-1 is explicitly decided (AD-6), OQ-2/OQ-3 correctly delegated to and resolved by UX, idempotency/timezone/recompute/error-shape/limits are all pinned. Leaks found: **C1** (client date stamping), **H1** (route inventory), **M1** (schema bootstrap), **M3** (5xx shape). *Fail until C1/H1 are fixed.*
2. **Every Rule enforceable and preventing its divergence?** Nearly all — rules are phrased as checkable prohibitions (no argless `new Date()` in domain, no streak column, no SQL outside `api/src/db`, no CORS middleware) or pinned values. Two defects: AD-11's "**all** date/timezone handling lives in `api/src/domain/dates.ts`" is literally unsatisfiable (the client must stamp dates — C1), and AD-7's mechanism has the ICU-skew hole with undefined failure UX (M2). *Pass with those two exceptions.*
3. **Deferred items safe while waiting?** Yes. Each entry either changes nothing until a stakeholder yes (best-streak), is absorbed by the already-pinned model/signature (grace, weekly, heatmap, export), or is presentation-only. Backfill is correctly *rejected* with no extension point. One placement nit: `ON DELETE CASCADE` — a live schema decision — is stated only inside the hard-delete Deferred bullet (folded into M1's fix). *Pass.*
4. **Named tech verified-current (claimed 2026-07-05)?** Verified this review via registry queries: Vite **8.0.x** ✓, Vitest **4.1.x** ✓, Express **5.2.0** ✓, better-sqlite3 **12.6.x** ✓, TypeScript **6.0.x** ✓ all exist as current lines; Node **24** is Active LTS through Oct 2026 ✓; React **19.2** is the current stable line ✓. The spine's claim holds. *Pass.*
5. **Covers the driving spec's capabilities?** Yes. The map spans FR-1–FR-23, NFR-1–NFR-5, SM-1, and the Story 1.1 vertical-slice mandate; binds in the ADs cross-check against the PRD without gaps. L4 is a cosmetic row-placement nit. *Pass.*
6. **Every owned dimension decided/deferred/questioned?** Deployment & environments ✓ (AD-14: dev proxy vs single-process serve), infra/provider ✓ (local-only by NFR-3/AD-14, no hosting dimension exists), operations ✓ (schedulerless AD-10; `npm start`), config ✓ (env-vars-only convention, both vars named with defaults), logging ✓ (stderr-only, no request logs), error handling **partial** (M3), data lifecycle **partial** (M1 — bootstrap silent; backup implied but unstated), testing ✓ (three tiers pinned, `:memory:` + injected clock, root `npm test`). Auth explicitly decided as none. *Pass with M1/M3.*
7. **Lean; invariants not restatements; seed minimal; diagrams valid?** Yes. ADs add enforcement beyond the PRD (AD-4's "no streak column," AD-5's storage-layer idempotency mechanism, AD-6's shared window for both verbs) rather than restating it; adoption provenance is honestly marked (`[ADOPTED]` tags). Seed is a directory sketch plus two small diagrams. All three mermaid blocks (`graph LR`, `erDiagram`, `sequenceDiagram`) are syntactically valid. *Pass.*

## Summary

A disciplined spine that takes its sources seriously — the two-date window, the storage-layer idempotency, the ICU-membership timezone validation, and the schedulerless stance are all correctly lifted and hardened. The one place it looks away is the client's edge of the flagship: the spine repeats "the client computes nothing" so firmly that it forgot the client computes the *one* value the whole correctness story hangs on. Fix C1 and H1, fold in the mediums, and this is ready to drive epics.
