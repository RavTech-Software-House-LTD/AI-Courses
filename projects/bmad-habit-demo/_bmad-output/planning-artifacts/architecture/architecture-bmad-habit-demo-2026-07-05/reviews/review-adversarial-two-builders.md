# Adversarial Review — Two Independent Builders

- **Lens:** Attack the spine by constructing pairs of one-level-down units (stories built by independent agents) that each obey every AD to the letter yet build incompatibly.
- **Target:** `ARCHITECTURE-SPINE.md` (draft, 2026-07-05)
- **Units used:** Story 1.1 streaks vertical slice (domain + checkins API + scaffold), the habit-management story (CRUD routes + repository extensions), the check-in UI story (fetch client + habit-row toggle), the at-risk presentation story (streak display + header + visibility refetch).
- **Method note:** every finding below was tested against the letter of the ADs; candidates where one side would actually be violating a written rule were discarded (discard log at bottom).

## Verdict

**HOLES FOUND — not ready for story fan-out. 3 critical, 2 high, 3 medium, 2 low incompatible pairs. Each is closable with one new or tightened AD; none requires redesign.**

---

## Critical

### F1 — The habit-management route table does not exist; web and api will build different APIs `[CRITICAL]`

- **The two units:** the **habit-management story** (builds `api/src/http` habits routes) and the **check-in UI story** (builds `web/src/api/`, the only network code, which must also carry create/rename/archive/unarchive calls for the composer, row-menu, and archived-disclosure).
- **The exact clash:** the spine pins only three endpoints (`GET /api/habits`, `POST /api/habits/:id/checkins`, `DELETE /api/habits/:id/checkins/:date` — AD-8, the sequence diagram, and the inherited addendum). Create, rename, archive, and unarchive have **no path, no method, no body shape anywhere**. AD-7 constrains where `timezone` travels for GET/DELETE/POST/PATCH but never says which of those verbs each operation uses. Fully compliant divergence:
  - API builder: `POST /api/habits {name, emoji?, timezone}`, rename `PATCH /api/habits/:id {name?, emoji?, timezone}`, archive `POST /api/habits/:id/archive {timezone}`, unarchive `POST /api/habits/:id/unarchive {timezone}`. All plural nouns, all AD-7-conformant.
  - Web builder: archive as `PATCH /api/habits/:id {archived: true, timezone}` (reading AD-8's `archived: boolean` field as the natural PATCH target), rename as `PATCH` with a different field set.
  - Result: the row-menu's Archive tap returns 404 against a fully AD-compliant API. HTTP is *the only* coupling between the workspaces (AD-8, paradigm diagram), so there is no compiler or shared code to catch this — it surfaces only at integration.
- **The AD gap:** AD-8 defines the response shape (HabitRow) but not the request surface. The spine's "wire contract" is half a contract.
- **Proposed AD (new, AD-16 — Endpoint table):** pin the complete route map as normative:
  | Operation | Method + path | Request | Success |
  |---|---|---|---|
  | List | `GET /api/habits?timezone=` | — | 200 `HabitRow[]` |
  | Create | `POST /api/habits` | `{name, emoji?, timezone}` | 200 `HabitRow` |
  | Rename / emoji / archive / unarchive | `PATCH /api/habits/:id` | `{name?, emoji?, archived?, timezone}` — partial semantics per F5 | 200 `HabitRow` |
  | Check-in | `POST /api/habits/:id/checkins` | `{date, timezone}` | 200 `HabitRow` |
  | Undo | `DELETE /api/habits/:id/checkins/:date?timezone=` | — | 200 `HabitRow` |
  No other routes exist. `contract.ts` exports this table (paths + methods) so `web/` imports it type-only rather than retyping strings.

### F2 — Nobody owns the client's "today"; two web sub-units can disagree with each other and with the flagship `[CRITICAL]`

- **The two units:** the **check-in UI story** (must send "the client-computed target Local Date" in `POST …/checkins` per FR-7/AD-6) and the **at-risk presentation story** (must render the header's "current Local Date in the detected IANA Timezone" per EXPERIENCE.md).
- **The exact clash:** the paradigm section says `web/` "computes nothing," yet FR-7 and the header *require* the client to compute a Local Date — the spine is unsatisfiable as written, so each builder discounts it in their own direction. Every constraint that would force correctness (AD-3's ban on ambient `Date`, AD-11's "all date/timezone handling lives in `api/src/domain/dates.ts`", the `Intl`-with-explicit-`timeZone` rule) is **scoped to `api/src/domain/` only**. Fully compliant divergence:
  - Check-in UI builder computes the target date as `new Date().toISOString().slice(0, 10)` — UTC. At 23:59:58 in `Asia/Jerusalem` (UTC+3) this yields **tomorrow's** date... and at 01:30 it yields **yesterday's**; either way the near-midnight tap — UJ-1's climax, edge #1 of the test matrix, "the top real-world failure mode" — credits the wrong day or draws a 400 `DATE_OUT_OF_WINDOW`. No AD is violated: the forbidden-list lives in the api workspace.
  - Header builder uses `Intl.DateTimeFormat('en-CA', { timeZone })` correctly. The header now displays July 5 while the check-in writes July 6 — the app's stated trust affordance ("the app states which day it believes it is") actively lies about the day the write will target.
- **The AD gap:** AD-11 centralizes date logic in a module the web cannot import at runtime (AD-13 forbids runtime value crossing), and no AD governs the one date computation the client must perform. The structural seed even acknowledges the sibling concern ("web/src/api … also detects the IANA timezone") but is silent on the date.
- **Proposed AD (new, AD-17 — Client Local Date, one helper):** `web/` computes exactly one date-shaped value: today's Local Date, in exactly one function co-located with timezone detection in `web/src/api/` (e.g. `todayLocalDate(tz: string, now?: Date): string` implemented via `Intl.DateTimeFormat` with explicit `timeZone` — `Date.prototype.toISOString`/UTC getters are forbidden in `web/` for date derivation). The header, check-in body, and undo path all consume this single helper; a web unit test pins it at a simulated near-midnight instant in a non-UTC zone. Amend the paradigm sentence to "computes no streak values; its only date computation is the single Local-Date helper."

### F3 — `computeStreak`'s `completionDates` has no ordering/uniqueness contract; repository and domain each assume the other normalizes `[CRITICAL]`

- **The two units:** **Story 1.1's domain author** (implements `computeStreak(completionDates: string[], timezone, now)` per AD-3) and the **habit-management story's repository author** (extends `api/src/db/` with the list-endpoint query feeding streaks for every habit per AD-12).
- **The exact clash:** AD-3 fixes the signature but says nothing about whether `completionDates` is sorted, in which direction, or deduplicated, and no rule assigns normalization to either side. Fully compliant divergence:
  - Domain author implements the natural walk-back: assume ascending order, treat `dates[dates.length - 1]` as the most recent completion, count backward.
  - Repository author writes `SELECT local_date FROM completions WHERE habit_id = ?` — no `ORDER BY`, which in SQLite returns **insertion order**. Insertion order genuinely diverges from date order under the spine's own rules: AD-6's yesterday window means a delayed 23:59 check-in (dated yesterday) can be inserted *after* the new day's completion. The habit then reports At Risk (or a truncated count) while actually Active — a wrong flagship number produced by two compliant builders, invisible to Story 1.1's tests (whose hand-built fixtures happen to be sorted).
  - Same gap, second face: the plain-data test matrix may pass duplicate dates; storage's `UNIQUE` guarantee doesn't reach the pure function's domain, so "what does `computeStreak(['2026-07-05','2026-07-05'], …)` return" is currently a per-builder choice.
- **The AD gap:** AD-3 specifies a signature, not a data contract; AD-12 specifies where SQL lives, not what it must guarantee.
- **Proposed AD (tighten AD-3 + AD-12):** `completionDates` is a **strictly ascending, duplicate-free** array of valid `YYYY-MM-DD` strings; this is a documented precondition of `computeStreak` (behavior on unsorted/duplicated input is out of contract). The repository owns the guarantee: every completion-dates query ends `ORDER BY local_date ASC` (uniqueness already storage-guaranteed by AD-5), pinned by a repository test that inserts out of date order and asserts sorted output.

---

## High

### F4 — HabitRow doesn't say *which date* is "done today," so Undo has no well-defined target; matrix edge #6 is unimplementable from the UI `[HIGH]`

- **The two units:** the **check-in UI story** (habit-row toggle: "tap when done today = Undo … deletes the Completion identified by the explicit Local Date carried in the request") and **Story 1.1's checkins API** (AD-6: an in-window delete of an absent Completion is a *silent no-op success* returning the recomputed HabitRow).
- **The exact clash:** the client must send `DELETE …/checkins/:date`, but AD-8's HabitRow carries no completion date — the client can only (a) recompute "today" at undo-tap time, or (b) cache the date it sent at check-in time. Both are compliant; they diverge exactly in the window the PRD's test matrix names (edge #6: complete 23:50, undo 00:10):
  - Builder (a): at 00:10 computes the new day, `DELETE` targets a date with no Completion → AD-6 makes it a **success no-op**; the 23:50 mis-tap silently survives, the response flips the row to At Risk, and neither side can even detect the miss because the API is contractually forbidden from erroring.
  - Builder (b): caches and deletes 23:50's date → correct. But (b) exists nowhere in the spine, dies on page reload (the cache is gone; HabitRow can't rehydrate it), and contradicts "renders only server-returned" discipline.
  - Corollary clash: "done today" itself (which arms the Undo branch and the check-indicator) is only derivable as `state === 'active'` — a client-side re-derivation of streak semantics that PRD §5 forbids the client from doing, yet the UI cannot function without it.
- **The AD gap:** AD-8's wire shape omits the one fact the toggle needs; AD-6's no-op tolerance turns the resulting misfire from an error into silent data corruption.
- **Proposed AD (tighten AD-8):** add `completedToday: string | null` to HabitRow — the `local_date` of the Completion that makes the state `active` (evaluated in the request's timezone at the response's Reference Time), else `null`. Normative consumption: the check-indicator and the row's toggle branch render from `completedToday !== null` (never from `state`); Undo sends `DELETE` with **exactly** `completedToday`, never a client-recomputed date. This makes matrix edge #6 pass by construction and removes the client's only remaining semantic re-derivation.

### F5 — Emoji `null` vs `""` vs whitespace, and PATCH partial-update semantics, are unpinned `[HIGH]`

- **The two units:** the **habit-management story** (create/rename handlers + storage) and the **check-in UI story / at-risk presentation story** (composer, row-menu rename, row rendering of `emoji`).
- **The exact clash:** AD-8 types `emoji: string | null`; AD-15 says emoji is "optional free text ≤ 16 UTF-16 code units, **stored verbatim**." Fully compliant divergence:
  - The composer submits its empty optional field as `emoji: ""`; the API stores `""` *verbatim* (as instructed) and every GET thereafter returns `emoji: ""` — a legal `string | null`. The rendering unit implements FR-5 ("a Habit without an Emoji renders name-only") with the equally legal check `emoji !== null` → renders an empty glyph slot and an accessible name of "`, morning run`". Whitespace-only emoji (`" "`) is likewise "stored verbatim" and is now a present-but-invisible emoji forever.
  - Rename is worse: EXPERIENCE prefills the emoji field; the user clears it and saves. Does the fetch client send `emoji: ""`, `emoji: null`, or omit the key? Does the API read an absent `emoji` as "unchanged" or "clear"? Every combination is currently compliant, so *clearing an emoji* works or silently doesn't depending on which two builders you drew. And since AD-15 binds FR-2, a rename-only-the-emoji `PATCH` without `name` is `NAME_REQUIRED` under one reading ("name is required") and a partial update under the other. `PATCH {timezone}` with no other fields is a 200 no-op or a 400 — unpinned.
- **The AD gap:** AD-15 defines validation limits but not canonicalization or partial-update semantics; AD-8 permits two representations of "no emoji" on the wire.
- **Proposed AD (tighten AD-15 + the AD-16 table):** emoji is trimmed before validation; empty/whitespace-only after trim is stored as SQL `NULL`; the wire value is `null` or a non-empty trimmed string — `""` never appears in a HabitRow (pinned by API test). PATCH partial semantics: absent key = unchanged; `emoji: null` = clear; `name`, when present, passes FR-1 validation (absent = unchanged, never `NAME_REQUIRED`); a PATCH carrying only `timezone` is a 200 no-op returning the recomputed HabitRow. FR-5's client check is `emoji !== null`.

---

## Medium

### F6 — Error precedence and id grammar: 400-vs-404 ordering drifts across stories, and non-numeric ids have no legal code `[MEDIUM]`

- **The two units:** **Story 1.1's checkins routes** and the **habit-management story's** `PATCH /api/habits/:id`.
- **The exact clash:** for a request with an unknown habit id *and* an invalid timezone, Story 1.1's builder follows AD-12's pipeline ("validation → repository") and returns 400 `INVALID_TIMEZONE`; the habit-management builder reads AD-9's "unknown habit id → 404" as an addressing concern that precedes body validation and returns 404 `HABIT_NOT_FOUND`. Both cite the spine; the two stories' supertest suites pin opposite orderings and the API behaves differently per route family. Sharper still: `POST /api/habits/abc/checkins` — AD-9's **closed** code set contains nothing for a malformed id, so one builder returns 404 `HABIT_NOT_FOUND` (via NaN lookup), another 400 with an invented code (violation forced by the gap), a third lets Express fall through. Ids like `007`, `1.5`, `-1` are each builder's coin flip.
- **The AD gap:** AD-9 fixes codes but not precedence; no rule defines id grammar.
- **Proposed AD (tighten AD-9):** normative check order for every `/api/habits*` request: (1) id grammar — `:id` must match `^[1-9][0-9]*$`, else 404 `HABIT_NOT_FOUND`; (2) `timezone`; (3) date format; (4) date window; (5) habit existence → 404. Validation failures therefore always beat 404 except pure addressing. Pinned by one shared supertest exercised against both route families.

### F7 — `INVALID_DATE` is a code without a definition, so AD-6's "validate identically" cannot be built identically `[MEDIUM]`

- **The two units:** **Story 1.1** (POST checkins date validation) and the **check-in UI story's undo** (DELETE `:date` validation) — AD-6 orders them to validate "identically" but neither can see the other's parser.
- **The exact clash:** AD-9 lists `INVALID_DATE`; no AD says what an invalid date *is*. Builder A validates `^\d{4}-\d{2}-\d{2}$` plus real-calendar check (rejects `2026-02-30`, `2026-7-5`, `2026-07-05T00:00:00`); builder B round-trips through `new Date(s)` (accepts `2026-07-05T00:00:00`, silently rolls `2026-02-30` over to March 2 — which is then *in window or not* depending on the day). The same crafted string is `INVALID_DATE` on POST and `DATE_OUT_OF_WINDOW` (or accepted!) on DELETE. Related envelope hole: a malformed JSON body dies inside `express.json()` and surfaces as Express's default HTML 400 — the closed code set gives the builder no compliant envelope code for it, while AD-9's "no user input may produce a 5xx" plus the client's `body.error.code` parsing assume the envelope is total.
- **The AD gap:** AD-6 mandates identical validation without defining it; AD-9's envelope is not declared total over `/api/*` and its code set can't cover parse-stage failures.
- **Proposed AD (tighten AD-9):** define `INVALID_DATE` = fails `^\d{4}-\d{2}-\d{2}$` or is not a real proleptic-Gregorian calendar date; the parser lives once in `api/src/http/` (validation helper) and both checkin routes import it — "identically" becomes "same function." Extend the code set with `INVALID_BODY` (unparseable/non-object JSON body) and declare: **every** non-2xx response under `/api/*` carries the AD-9 envelope, including express.json failures and unmatched routes (404 `HABIT_NOT_FOUND` reserved for habits; add `NOT_FOUND` for unmatched paths), enforced by a final error-handling middleware.

### F8 — "The server's Reference Time" is read more than once per request; window check and recompute can straddle midnight `[MEDIUM]`

- **The two units:** **Story 1.1's route** (calls `clock.now()` for AD-6 window validation) and the **same request's recompute step** (calls `clock.now()` again for AD-3) — one request, two clock reads, written by the same or different hands; nothing says the instant is shared.
- **The exact clash:** a check-in dated D arrives at 23:59:59.99; window validation (read 1) accepts D as "today"; `computeStreak` (read 2) runs at 00:00:00.01, where D is now "yesterday" → the write response is `at-risk` — directly contradicting FR-18's contract, which the at-risk presentation story renders verbatim ("tap from At Risk n → Active n+1 in the same interaction"). Both builders comply: AD-3 only says every caller supplies `now`; it never says the *same* `now`. The identical drift infects `GET /api/habits` if each habit's recompute reads the clock separately — one list response where row 3 and row 4 disagree about what day it is.
- **The AD gap:** AD-3/AD-6 treat Reference Time as available, not as request-scoped.
- **Proposed AD (tighten AD-6/AD-12):** each HTTP request reads the injected clock **exactly once**, at route entry; that single `now` feeds window validation and every `computeStreak` call in the request. Pinned by a fake-clock test that increments on every `now()` call and asserts one tick per request.

---

## Low

### F9 — Success status codes unpinned: 201/204 vs 200 `[LOW]`

- **The two units:** the **habit-management story** (returns RESTfully conventional `201 Created` for POST /api/habits) and the **check-in UI story's fetch client** (checks `res.status === 200` because every spine example — sequence diagram, AD-6 "return the recomputed HabitRow" — says 200). A `204 No Content` DELETE is likewise arguable-compliant with AD-6's "succeed" while violating AD-8's "every write returns the full updated HabitRow" only under one reading.
- **The AD gap / proposed fix:** fold into AD-16's table (F1): every success is `200` with a JSON body (`HabitRow` or `HabitRow[]`); `201`/`204` are forbidden. Fetch client treats only 200 as success.

### F10 — Mechanics both workspaces must agree on but no AD assigns: type-import wiring and DB-path resolution `[LOW]`

- **The two units:** **Story 1.1's scaffold** vs the **check-in UI story**: AD-13's `import type` of `api/src/http/contract.ts` across npm workspaces needs a concrete mechanism (relative `../../api/src/…` path vs tsconfig path alias vs project references); two builders pick differently and one of `web`'s `tsc --noEmit`, `vite build`, or `api`'s `rootDir` breaks. Separately, AD-14's default `api/data/habits.db` is CWD-relative: an api-workspace script run with `cwd=api/` resolves it to `api/api/data/habits.db` while the root `npm start` resolves it to the intended path — two processes, two databases, both "compliant."
- **Proposed fix (tighten AD-13/AD-14):** pin the import mechanism (web tsconfig `paths: {"@contract": ["../api/src/http/contract.ts"]}` + `verbatimModuleSyntax` so a value import fails the build); define the DB default as resolved **from the repo root** (or the api package dir via `import.meta.dirname`), never `process.cwd()`.

---

## Discarded candidates (checked, not holes)

- **Archived habits receiving check-ins** — AD-6 explicitly closes it ("`archived` never gates completion writes; display-tier only").
- **Duplicate check-in / delete-of-absent divergence between POST and DELETE** — AD-6 closes both as in-window no-op successes returning HabitRow.
- **Timezone missing on date-irrelevant requests (create/rename)** — AD-7's "every `/api/habits*` request" is unambiguous, if slightly wasteful; both builders converge.
- **Stored dates reinterpreted after travel** — AD-5 + FR-13 close it.
- **A second streak derivation growing in the client** — banned four separate times (AD-3, AD-4, AD-8, PRD §5); a builder doing it is non-compliant, hence not a valid pair. (Its one legal residue — deriving "done today" from `state` — is F4.)
- **Row reordering on check-in / at-risk-first sort** — EXPERIENCE resolves OQ-3 explicitly to creation order; AD-8 pins id ordering.
- **Trailing slash / route casing** — Express 5 defaults are shared by both builders since AD-1 pins the framework and version; observable drift requires someone to *enable* strict routing, which no compliant builder has a reason to do.

## Closure summary

| # | Tier | Close with |
|---|---|---|
| F1 | Critical | New AD-16: normative endpoint table in `contract.ts` |
| F2 | Critical | New AD-17: single client Local-Date helper, UTC-derivation ban in `web/` |
| F3 | Critical | Tighten AD-3/AD-12: ascending-unique precondition, repository `ORDER BY` |
| F4 | High | Tighten AD-8: `completedToday: string \| null` drives indicator + Undo target |
| F5 | High | Tighten AD-15 + AD-16: emoji canonicalization (`""` never on wire), PATCH partial semantics |
| F6 | Medium | Tighten AD-9: precedence order + id grammar |
| F7 | Medium | Tighten AD-9: `INVALID_DATE` definition, shared validator, envelope totality (`INVALID_BODY`, `NOT_FOUND`) |
| F8 | Medium | Tighten AD-6/AD-12: one `clock.now()` per request |
| F9 | Low | Fold into AD-16: all successes are 200 + body |
| F10 | Low | Tighten AD-13/AD-14: pinned import mechanism, root-anchored DB path |
