# Review — Verification Audit (web-research / reality-check lens)

- **Target:** `ARCHITECTURE-SPINE.md` (architecture-bmad-habit-demo-2026-07-05)
- **Lens:** Was every committed decision web-researched or reality-checked rather than asserted from training data?
- **Reviewed:** 2026-07-05
- **Tooling note:** WebSearch, WebFetch, and outbound npm/curl were denied in this review session. All cross-checks were performed via the context7 registry/docs MCP (the same channel the authoring run used) plus the authoring memlog (`.memlog.md`). Where context7 could not settle a fact, it is explicitly marked unresolved below rather than asserted.

## Verdict

**PASS WITH CONCERNS.** Every pinned version in the Stack table independently reproduced against live registry data today — including the four that training data alone would get wrong (TypeScript 6.0, Vite 8.0, Express 5.2, better-sqlite3 12.6) — and the Vitest **4.1** pin turns out to be load-bearing (Vite 8 support landed in 4.1, not 4.0), which is strong evidence of genuine verification, not assertion. No finding invalidates an AD. The concerns are three behavioral seams the run could not or did not verify: the client↔server timezone-identifier skew hiding inside AD-7, the foreign-key interaction with `INSERT OR IGNORE` (and the FK pragma living only in the memlog, not the spine), and a malformed-JSON request class that escapes AD-9's error envelope.

## Cross-check results (claim by claim)

| Spine claim | Result | Evidence |
| --- | --- | --- |
| TypeScript 6.0 current | **Confirmed exists** — v6.0.2 in registry | context7 `/microsoft/typescript` version list |
| Vite 8.0 current | **Confirmed** — v8.0.0 / 8.0.7 / 8.0.10 listed | context7 `/vitejs/vite` version list |
| Vitest 4.1 current | **Confirmed** — v4.1.6 listed | context7 `/vitest-dev/vitest` |
| Vitest 4.1 ↔ Vite 8 compatible | **Confirmed, and the pin is load-bearing** — peer range `"vite": "^6.4.0 \|\| ^7.0.0 \|\| ^8.0.0"`; the Vitest 4.1 release notes say Vite 8 support was *added in 4.1*. Pinning 4.0 would have been wrong; the spine pins 4.1. | Vitest `package.json` peerDependencies + `docs/blog/vitest-4-1.md` via context7 |
| Express 5.2 current | **Confirmed** — v5.2.0 listed | context7 `/expressjs/express` |
| Express 5 ↔ Node 24 | **Consistent** — Express 5 requires Node ≥ 18; Node 24 well inside | Express docs (known floor; nothing found contradicting) |
| React 19.2 current | **Confirmed** — v19.2.7 listed (no newer minor surfaced) | context7 `/react/react` |
| better-sqlite3 12.6 current | **Confirmed** — v12.6.2 listed | context7 `/wiselibs/better-sqlite3` |
| better-sqlite3 ↔ Node 24 prebuilds | **Confirmed at doc level** — README: "Prebuilt binaries are available for LTS versions of Node.js"; Node 24 is Active LTS | better-sqlite3 README via context7 |
| Node 24 Krypton = Active LTS on 2026-07 | **Accepted** — authoring run verified against nodejs.org/en/about/previous-releases (memlog line 15); fully consistent with the published cadence (Node 24 Active LTS Oct 2025 → Oct 2026, Node 26 Current from Apr 2026, Node 22 Maintenance). Could not re-fetch nodejs.org in this session. | memlog + release-schedule consistency |
| `Intl.supportedValuesOf('timeZone')` returns canonical/primary identifiers only | **Confirmed via MDN** — "the standardization of Temporal requires browsers to always return the primary identifier in the IANA database" (`Asia/Kolkata`, not `Asia/Calcutta`). MDN adds the same caveat the memlog recorded: the primary set "may change over time" with the tz database. | MDN `Intl/supportedValuesOf` via context7 `/mdn/content` |
| Express 5 forwards rejected promises from async handlers to error middleware | **Confirmed** — History.md 5.0.0-alpha.7: "basic support for returned, rejected Promises in the router". The spine doesn't lean on this explicitly, but AD-9's "no 5xx" is only achievable with it plus a terminal error middleware (see Finding 3). | Express History.md via context7 |
| supertest, @testing-library/react (adopted unpinned) | **Still unpinned** — context7 has no version registry for either (supertest resolves to `/forwardemail/supertest`, i.e. maintainership moved to the forwardemail/ladjs org — worth knowing, not alarming; RTL's list is stale). The memlog's assumption (line 39) stands and this session could not close it either. RTL React 19 support **is** confirmed (README: "supports both React 18 and React 19"); supertest works against any `http` listener, so Express 5 compat is structural. | context7 resolve + RTL README |

## Findings

### Critical

None. No committed decision was found to be false, stale, or incompatible.

### High

**H-1. AD-7's guarantee is joint client+server, but only the server half was verified — identifier skew can brick a legitimate user.**
- **Location:** AD-7 (and the `web/src/api/` note in the Structural Seed).
- **What was verified:** that Node's `Intl.supportedValuesOf('timeZone')` returns canonical-only identifiers (MDN, confirmed again in this review).
- **What was never verified:** that the value a *browser* reports from `Intl.DateTimeFormat().resolvedOptions().timeZone` is always a member of the *server's* Node list. MDN (fetched this review) documents two relevant facts: (a) post-Temporal standardization, engines return identifiers "without canonicalization to a different alias," and (b) the primary-identifier set **tracks the platform tz database and changes over time** (renames like `Europe/Kiev`→`Europe/Kyiv`; entirely new zones such as `America/Coyhaique`, added in tzdb 2025a). A browser whose ICU/tzdb is newer or older than the server Node's can auto-detect an identifier the server's membership check rejects → **every** request from that user returns 400 `INVALID_TIMEZONE`, and since AD-7 also mandates "no settings surface," the user has no recourse. Total per-user outage on the product's only screen.
- **Why the strictness buys nothing here:** alias rejection defends against hand-crafted input, but AD-7's only client is auto-detection. The deprecated-alias threat model and the auto-detect reality don't overlap.
- **Fix:** validate by *constructibility* — `new Intl.DateTimeFormat(undefined, { timeZone })` in a try/catch (throws `RangeError` on genuinely invalid identifiers, accepts aliases and skewed-but-real zones) — either as the sole check or as an OR alongside membership. Keep the alias-rejection unit test only if the policy is consciously retained, and in that case add the skew failure mode to the spine as a known risk. One sentence in AD-7 decides this; it should not be left to the implementer.

### Medium

**M-1. `INSERT OR IGNORE` semantics adopted without the foreign-key caveat, and the FK pragma exists only in the memlog.**
- **Location:** AD-5, AD-12, the write-path sequence diagram, and Deferred ("`ON DELETE CASCADE` is already in the schema").
- **Issue:** two SQLite behaviors relevant to committed rules were never in the verified-facts list: (a) the `IGNORE` conflict-resolution algorithm suppresses UNIQUE violations but **does not apply to foreign-key violations** (SQLite `lang_conflict.html`) — so with FKs enforced, `INSERT OR IGNORE INTO completions` for a nonexistent habit id *throws* (better-sqlite3 raises synchronously) rather than ignoring, producing a 500 unless the route 404s first; the sequence diagram goes straight from window validation to the INSERT with no habit-existence step shown. (b) SQLite ships with `foreign_keys` **OFF per connection** and better-sqlite3 does not auto-enable it — the memlog decision (line 26) says "Foreign keys ON," but the spine document never states it, and the Deferred section's hard-delete plan silently depends on a pragma the spine doesn't mandate. Context7's SQLite docs index could not reproduce the `ON CONFLICT` page this session, so both behaviors remain training-data-grade until pinned.
- **Fix:** promote "connection opens with `PRAGMA foreign_keys = ON`" from memlog to spine (Consistency Conventions or AD-12); add the habit-existence 404 check as an explicit step before completion writes in AD-12/the diagram; pin both behaviors (duplicate-ignored, missing-habit-404-not-500, cascade-on-delete) with integration tests in the Story 1.1 slice.

**M-2. AD-9's "No user input may produce a 5xx" was asserted without checking the one error class the stack itself generates: malformed JSON bodies.**
- **Location:** AD-9.
- **Issue:** a `POST /api/habits` with a syntactically invalid JSON body is user input; `express.json()` rejects it before any route validation runs, and Express's **default** error handler answers — outside the `{ error: { code, message } }` envelope, with no code from AD-9's fixed set (which has no entry for unparseable bodies). The contract is broken by any stray curl. Express 5's promise-forwarding (verified this review) makes the fix cheap, but the spine neither mandates a terminal error middleware nor reserves a code.
- **Fix:** add to AD-9: a terminal error-handling middleware is required; body-parse failures map to 400 with a code (add `INVALID_JSON` to the fixed set, or explicitly document reuse); anything unrecognized maps to a 500 *in the same envelope*. Pin with a supertest case sending `{"name":`.

**M-3. supertest and @testing-library/react remain version-unpinned after two verification passes.**
- **Location:** Testing row of Consistency Conventions; Stack table (absent).
- **Issue:** the memlog honestly records the assumption (npm unreachable in the authoring sandbox); this review's session was equally blocked (WebFetch/WebSearch/npm denied; context7 carries no version registry for either package). Both majors do move slowly and RTL's React-19 support is now doc-confirmed, so risk is low — but the spine's Stack section is headed "Verified current 2026-07-05," and a reader will assume the testing pair got the same treatment.
- **Fix:** the scaffold story (Story 1.1) must resolve and pin both from the live registry as an explicit acceptance criterion; meanwhile add them to the Stack table marked "unpinned — resolve at scaffold" so the verification boundary is visible in the spine itself, not just the memlog.

### Low

**L-1. RTL ≥ 16 requires `@testing-library/dom` as an explicit sibling install** (RTL README, confirmed this review: "npm install --save-dev @testing-library/react @testing-library/dom … required for RTL versions 16 and above"). The Testing convention lists "@testing-library/react + jsdom" only. Harmless if the scaffold discovers it, but naming it saves a broken first `npm test`. Same row correctly names `jsdom`, which Vitest likewise requires as a separate install (confirmed).

**L-2. Vitest 5.0 migration docs already exist on the Vitest main branch** (requires Vite ≥ 6.4, Node ≥ 22.12) — a next major is imminent or just landed. The 4.1 pin remains valid and Vite-8-compatible either way; just re-confirm "latest stable" at scaffold time rather than assuming 4.1 still is. Same for React minor drift (19.2.7 confirmed today; later minors may exist unindexed).

**L-3. AD-15's parenthetical "≤ 16 UTF-16 code units (accommodates ZWJ sequences)" is plausible but was never verified against the RGI emoji set.** Common ZWJ sequences fit (family-of-four ≈ 11 units; kiss-with-skin-tones ≈ 15; tag-sequence flags ≈ 14), but the claim is stated as fact. Zero product risk given the free-text policy — either soften to "accommodates common ZWJ sequences" or have the scaffold pin one long-sequence acceptance case.

**L-4. Stack table provenance is coarser than the memlog.** The table's single header line ("Verified current 2026-07-05 (nodejs.org, MDN, context7 registry queries)") flattens three different evidence grades the memlog carefully distinguishes (nodejs.org page read, context7 registry, MDN behavior check, and two explicit assumptions). The spine is the document builders read; one footnote separating "registry-verified" from "adopted unpinned" would make the verification boundary self-documenting.

## What this lens found solid (for the record)

- All seven Stack pins reproduce against live registry data today; none are training-data fossils. TypeScript 6.0, Vite 8, Express 5.2, and better-sqlite3 12.6 in particular are pins a model asserting from pre-2026 memory would likely have gotten wrong (5.9 / 7.x / 5.1 / 12.4 respectively).
- The Vitest **4.1** (not 4.0) pin exactly matches the first Vite-8-compatible release line — the strongest single piece of evidence that versions were checked, not recalled.
- The `Intl.supportedValuesOf` canonical-only claim, including its "pinned by unit test because the set tracks the tz database" caveat, matches MDN verbatim.
- The memlog is exemplary about declaring its two unverified adoptions as assumptions; the gap is only that the spine document doesn't surface that boundary (M-3, L-4).
- No date library, no starter/template dependency, and no CDN/service dependency exist anywhere in the spine — the surface that *could* go stale is deliberately tiny.
