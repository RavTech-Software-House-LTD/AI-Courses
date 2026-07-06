---
name: bmad-habit-demo
status: final
sources:
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/prd.md
  - _bmad-output/planning-artifacts/prds/prd-bmad-habit-demo-2026-07-05/addendum.md
  - _bmad-output/planning-artifacts/briefs/brief-bmad-habit-demo-2026-07-05/brief.md
  - demo-run/inputs/concept.md
updated: 2026-07-05
---

# bmad-habit-demo — Experience Spine

> Peer contract to `DESIGN.md` (how it looks). This file owns how it works. Vocabulary is the PRD §3 Glossary, verbatim. Spines win on conflict with any mock or import.

## Foundation

Single-surface responsive web SPA: React + Vite, plain React + CSS against `DESIGN.md` tokens — no component library [ASSUMPTION: one list on one screen; a UI system would cost more than it saves]. Desktop and mobile browsers share one single-column layout. Local-first: the only network is the local API. The client renders the server-returned `{state, length}` and never re-derives it (PRD §5). The IANA Timezone is auto-detected via `Intl` and sent on every request; there is no settings surface of any kind.

## Information Architecture

One screen — the Daily List. Every region lives on it; there are no routes and no modals. The only floating element is the row-menu popover, one level deep.

| Region | Where | Purpose |
|---|---|---|
| header | Top | "Today" + the current Local Date in the detected IANA Timezone — the app states which day it believes it is (trust affordance for the day-boundary flagship) |
| Habit rows (habit-row) | Center | One row per non-Archived Habit: check-indicator, Emoji + name + state line, streak-display, row-menu trigger |
| add-composer | Below the list | Create a Habit (name + optional Emoji) without leaving the screen |
| archived-disclosure | Bottom, only when ≥ 1 Archived Habit exists | Collapsed "Archived (n)"; expanding reveals Archived Habits with an Unarchive action (FR-4's affordance without a second screen) |

**Row ordering (resolves PRD Open Question 3): stable creation order.** At-Risk-first was rejected: a state-derived sort either reshuffles the list in the same interaction as a Check-in (At Risk → Active — exactly what FR-6 forbids) or demands freeze-on-load complexity that still reorders on every FR-20 refetch. A personal list of a handful of habits is navigated by spatial memory, and At Risk is already unmissable on a one-screen list via `{colors.amber}`, the hollow flame, and its state line. New Habits append at the end; Unarchive restores a Habit to its creation-order position. Manual reorder stays deferred (PRD §6.2).

## Voice and Tone

Microcopy is part of the mechanic: the break rule is discoverable in the UI, never learned by surprise (FR-16). Tone: honest, calm, second person, no exclamation marks, no guilt.

| Do | Don't |
|---|---|
| "Check in to keep your 12-day streak" | "⚠️ Your streak expires in 3 hours!" |
| "Missed a day — tap to start a new streak" | "You lost your 12-day streak." |
| "Done today" | "Great job! Keep it up! 🎉" |
| State the rule as mechanics ("a missed day…") | Blame the user ("you failed to…") |

**Microcopy registry (resolves PRD Open Question 2 — final wording).** These strings are the contract; `{n}` is the Current Streak length with singular handled ("1-day"):

| Key | String | Notes |
|---|---|---|
| state.active | Done today | State line; count beside it is the run ending today (FR-14) |
| state.at-risk | Check in to keep your {n}-day streak | State line; names the count as the run at stake — the run ending yesterday (FR-15). Encouraging, never alarming |
| state.broken | Missed a day — tap to start a new streak | State line; says why the streak ended and leads with the restart action (FR-16). The quiet grey 0 sits in streak-display |
| state.not-started | Not started yet | State line; streak-display shows the grey dash, never a zero (FR-17) |
| empty.list | Add a habit, do it daily, and watch your streak grow. | Teaches the mechanic in one sentence (FR-6) |
| composer.trigger | + Add habit | Collapsed add-composer row |
| composer.name.placeholder | Habit name | |
| composer.emoji.placeholder | Emoji (optional) | Free-text field, no picker (PRD FR-1 assumption) |
| composer.submit | Add | |
| composer.error.name | Give your habit a name. | Empty/whitespace name (FR-1); shown in `{colors.amber}`, not red |
| composer.error.name-length | That name is too long. | Over-length name (FR-1; exact limit architecture-owned). Same inline amber presentation as composer.error.name |
| menu.rename | Rename | |
| menu.archive | Archive | Immediate, no confirmation (FR-3) |
| archived.summary | Archived ({n}) | Disclosure summary |
| archived.action | Unarchive | |
| error.server | Can't reach the local server. | With retry button |
| error.retry | Retry | |
| a11y.checked-in | Checked in — {n}-day streak. | aria-live announcement after Check-in |
| a11y.undone | Check-in removed. | aria-live announcement after Undo |

## Streak State Presentation

The product's core vocabulary — one row communicates `{Streak State, Current Streak}` through three channels at once: icon shape, color, text (FR-23; grayscale-legible by shape alone).

| Streak State | Trigger (owned by server) | streak-display | check-indicator | State line | Count semantics |
|---|---|---|---|---|---|
| Active | Completion for today (FR-14) | Solid flame `{colors.flame}` + count | Filled checkmark | Done today | Run ending today |
| At Risk | Completion yesterday, none today (FR-15) | Hollow flame `{colors.amber}` + count | Empty circle | Check in to keep your {n}-day streak | Run ending yesterday — same number as yesterday's Active, only glyph and copy change |
| Broken | History exists, none today or yesterday (FR-16) | Grey `0`, no flame | Empty circle | Missed a day — tap to start a new streak | Always 0 |
| Not Started | No Completions (FR-17) | Grey `—`, no count | Empty circle | Not started yet | None — a dash, never a zero |

**At Risk is designed first, not as an Active variant** — it is the most-seen state (evening use) and the one moment the UI can change today's behavior (PRD §4.3).

Transitions the UI must honor:

- Check-in from At Risk with run `n` → Active `n+1` rendered in the same interaction from the write response; from Broken or Not Started → Active `1` (FR-18). No refresh, no recompute on the client.
- Midnight materializes on read, not on a timer: the app refetches on `visibilitychange`/window focus (FR-20), and rows re-render whatever the server returns (FR-19). No client-side countdowns or schedulers.
- Undo returns the row to whatever the remaining Completions imply — At Risk with yesterday's run intact, else Broken or Not Started (FR-9). Undoing today never damages the run ending yesterday.

## Component Patterns

Behavioral. Visual specs live in `DESIGN.md.Components`.

| Component | Use | Behavioral rules |
|---|---|---|
| header | Top of screen | Date is today's Local Date in the detected IANA Timezone; re-renders after every refetch. Static otherwise — no actions. |
| habit-row | Daily List | The whole row is one toggle button. Tap when not done today = Check-in; tap when done today = Undo (FR-7, FR-9) — instant, no confirmation, no toast; the row re-rendering from the write response *is* the feedback, and re-tap is the undo. Renders only server-returned `{state, length}`. Never reorders on interaction (FR-6). The row-menu trigger is the only zone excluded from the toggle target. |
| check-indicator | Inside habit-row | Purely presentational; mirrors "Completion exists for today". Not a separate tap target — the row is. |
| streak-display | Inside habit-row | Renders per the Streak State Presentation table. Reserves 4-digit width (NFR-2). Updates only from server responses. |
| add-composer | Below list | Collapsed to one ghost row. Expands in place; focus lands in the name field. Enter or "Add" submits; Esc collapses and clears. Any FR-1 validation failure (empty/whitespace → `composer.error.name`; over-length → `composer.error.name-length`) renders inline under the name field, field keeps focus, nothing submits. On success: composer collapses, new Habit appends at list end as Not Started (grey dash, FR-17). |
| row-menu | Per row | 44px "⋯" trigger, always visible (touch has no hover). Opens a two-item popover: Rename, Archive. Esc or outside-tap closes. Rename → the row's name and Emoji become inline fields, prefilled; Enter saves, Esc cancels; Current Streak and Streak State are untouched (FR-2). Archive → row leaves the Daily List immediately, no confirmation (FR-3); archived-disclosure count increments. |
| archived-disclosure | Bottom, conditional | Rendered only when ≥ 1 Archived Habit. Collapsed by default; remembers nothing across loads. Unarchive returns the Habit to its creation-order position with Current Streak and Streak State recomputed server-side — honestly reflecting days elapsed while Archived (FR-4). |
| empty-state | No non-Archived Habits | `empty.list` sentence above the add-composer. Present also when all Habits are Archived (the disclosure still shows below). |
| error-state | Local API unreachable | Replaces the list; header stays. Retry re-runs the initial fetch. No cached or offline writes — the API is local; if it is down, nothing works, say so plainly. |

## State Patterns

| State | Surface | Treatment |
|---|---|---|
| Cold load | Daily List | Fetch on mount; local API answers well under NFR-1's one second — render directly, no skeleton, no spinner. If the fetch fails → error-state. |
| Empty (no Habits) | Daily List | empty-state sentence + add-composer. No illustration, no onboarding tour. |
| All Habits Archived | Daily List | Same as Empty, with archived-disclosure visible below. |
| Write in flight | habit-row | The tapped row ignores further taps until the response lands (double-tap is absorbed server-side by FR-8 regardless — this is presentation hygiene, not correctness). No spinner for a local round-trip. |
| Write fails | habit-row | Row stays in its pre-tap state; `error.server` line appears above the list with Retry. Never render a streak value the server didn't return. |
| Validation error | add-composer | `composer.error.name` inline under the name field in `{colors.amber}` — a correction, not an alarm. |
| Regained visibility / focus | Daily List | Silent refetch in place (FR-20); rows update to the server's current truth — this is how midnight transitions appear (FR-19). No spinner, no layout shift, no reorder. |
| Menu open | row-menu | One level deep, closes on Esc / outside tap / action. Never stacks. |

## Interaction Primitives

- **Tap / click** anywhere on a habit-row toggles today's Completion — Check-in or Undo (the "⋯" zone excepted). One tap, no confirmation, in both directions.
- **Keyboard:** Tab traverses rows in creation order, then composer, then disclosure; Enter/Space toggles the focused row; the "⋯" trigger is separately focusable; Esc closes menu / composer / rename edit.
- **Text entry** only in the add-composer and inline rename.
- Every state change renders from the server's write response in the same interaction (FR-7, FR-18) — the tap is part of the reward loop.
- **Banned:** confirmation dialogs (nothing here is destructive — Archive is reversible, Undo is a re-tap); success toasts; drag, swipe, and long-press gestures; client-side streak math (PRD §5); optimistic streak rendering; timers or countdowns; red anywhere; notifications of any kind — the app never initiates contact.

## Accessibility Floor

Behavioral. Visual contrast lives in `DESIGN.md` (all text tokens ≥ 4.5:1; glyph tokens ≥ 3:1).

- WCAG 2.2 AA for the whole surface.
- Each habit-row is a `button` with `aria-pressed` = done-today, accessible name composed as "{Emoji-name} {name}, {state line}" — e.g. "Morning run, check in to keep your 12-day streak". Streak changes announce via a polite `aria-live` region: `a11y.checked-in` / `a11y.undone`.
- Every Streak State is legible with color removed: solid flame / hollow flame / numeral 0 / dash are four distinct silhouettes, each with a distinct text label (FR-23).
- Focus order = reading order = creation order. Focus ring per `{colors.focus}`, never suppressed.
- Touch targets: rows ≥ 56px, "⋯" trigger ≥ 44px.
- Counts in tabular numerals; 4-digit streaks never truncate (NFR-2).
- Reduced motion: the check-indicator fill and row-tint transitions become instant; nothing else moves anyway.

## Responsive & Platform

One column at every viewport — max-width 40rem centered, `{spacing.gutter}` gutters (16px under 480px). No breakpoint layout changes, no hover-dependent affordances (the row-menu trigger is always visible). Desktop adds keyboard traversal, nothing else. Not a native app; no PWA/offline claims in MVP.

## Inspiration & Anti-patterns

- **Lifted from Wordle:** fixed, predictable rules stated where you meet them — the Broken state line carries the reset rule, so it is never learned by surprise (FR-16).
- **Lifted from Strava:** "a day counts in the timezone you completed it in" — and the header shows the date the app believes in, so the user can see the day boundary the streak is judged against.
- **Rejected — Duolingo's freeze economy:** no grace tokens, no repair paths; an honest Broken is a correct outcome, not a failure to prevent (SM-C2).
- **Rejected — Snapchat streak anxiety:** streaks are private by design; At Risk reads as reassurance, never a countdown (PRD §5).
- **Rejected — GitHub's public streak (which GitHub deleted for inducing junk commits):** here the metric *is* the behavior, so there is nothing to game.
- **Deferred, not designed for — celebration chrome:** confetti, badges, and milestone bolding sit outside MVP (PRD §6.2 defers them; milestone bolding is tagged stretch — the PRD reserves "rejected" for Backfill alone). In MVP the +1 landing under your finger in the same tap is the whole reward.

## Key Flows

Mirrors PRD §2.3 journeys, names verbatim.

### Flow 1 — UJ-1: Noa keeps the streak alive at 9pm

1. Noa opens the app in the evening. The Daily List renders inside a second; the header reads today's date in her timezone.
2. Her "morning run" row shows the hollow amber flame and "Check in to keep your 12-day streak" — At Risk, the run ending yesterday.
3. She taps the row once.
4. **Climax:** in the same interaction the write response lands — check-indicator fills, the row tints `{colors.flame-tint}`, the flame turns solid, the count reads **13**, the state line reads "Done today". The `aria-live` region says "Checked in — 13-day streak." She closes the tab. Under five seconds end to end.

Edge (from UJ-1): it's 23:59:58 and her tap reaches the API after midnight. The request carried her Local Date and IANA Timezone, so the day credited is the day she experienced — the row still reads 13 (FR-7, FR-13). The UI does nothing special; correctness is the server's job.

Failure: the write fails → the row stays At Risk at 12, `error.server` appears with Retry. The UI never shows a 13 the server didn't confirm.

### Flow 2 — UJ-2: Noa starts a new habit

1. From the Daily List, Noa taps "+ Add habit".
2. The composer expands in place; she types "read 20 minutes", tabs to the Emoji field, enters 📖.
3. She presses Enter.
4. **Climax:** the composer collapses and a new row appears at the end of the list — 📖 read 20 minutes, grey dash, "Not started yet". No zero, no pressure; tomorrow it either becomes her first Check-in or stays a quiet dash.

Failure: she submits an empty name → "Give your habit a name." appears under the field in amber; focus stays; nothing is created (FR-1).

### Flow 3 — UJ-3: Noa undoes a mis-tap

1. Meaning to check in "read 20 minutes", Noa taps "morning run" — at once the row dims, the checkmark fills, the count increments.
2. She notices immediately and taps the same row again.
3. **Climax:** the Completion for today is removed in the same interaction — no confirmation dialog, no menu. The row returns exactly to its prior presentation: hollow amber flame, "Check in to keep your 12-day streak", count 12. Undoing today never damaged the run that ended yesterday (FR-9).
4. She taps the row she meant, and it flips to Done today.

Edge: an Undo formed before midnight but processed after deletes by the explicit Local Date it carried, removing the pre-midnight Completion, not the new day's (FR-9).
