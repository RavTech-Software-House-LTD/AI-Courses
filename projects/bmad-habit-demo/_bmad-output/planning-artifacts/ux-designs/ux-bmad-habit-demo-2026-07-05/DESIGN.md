---
name: bmad-habit-demo
description: Calm, single-screen visual identity for a local-first personal habit tracker — warm neutrals, a flame accent for living streaks, and structurally no alarm color.
status: final
updated: 2026-07-05
colors:
  # Warm-neutral base. [ASSUMPTION: palette authored headless — upstream fixes the
  # state vocabulary (flame, amber, grey dash) but not exact values.]
  paper: '#FAF9F7'
  surface: '#FFFFFF'
  ink: '#1C1917'
  ink-muted: '#57534E'
  ink-faint: '#78716C'
  line: '#E7E5E4'
  # State accents. There is deliberately no red token — see Colors.
  flame: '#C2410C'
  flame-tint: '#FFF7ED'
  amber: '#B45309'
  focus: '#1C1917'
typography:
  # One family: the system stack (defined once on body; all roles inherit it).
  # No webfonts — NFR-3 forbids network calls beyond the local API.
  body:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 15px
    fontWeight: '400'
    lineHeight: '1.5'
  title:
    fontSize: 20px
    fontWeight: '600'
    lineHeight: '1.3'
  habit-name:
    fontSize: 16px
    fontWeight: '500'
    lineHeight: '1.4'
  state-line:
    fontSize: 13px
    fontWeight: '400'
    lineHeight: '1.4'
  count:
    fontSize: 18px
    fontWeight: '600'
    lineHeight: '1'
rounded:
  sm: 6px
  md: 10px
  full: 9999px
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '5': 24px
  '6': 32px
  gutter: 20px
  list-gap: 8px
components:
  header:
    background: '{colors.paper}'
    title-color: '{colors.ink}'
    date-color: '{colors.ink-muted}'
  habit-row:
    background: '{colors.surface}'
    border: '1px solid {colors.line}'
    radius: '{rounded.md}'
    min-height: 56px
    padding-inline: '{spacing.4}'
    name-color: '{colors.ink}'
    state-line-color: '{colors.ink-muted}'
    done-background: '{colors.flame-tint}'
    done-name-color: '{colors.ink-muted}'
  check-indicator:
    size: 24px
    stroke: '{colors.ink-faint}'
    done-fill: '{colors.flame}'
    done-glyph: '{colors.surface}'
    radius: '{rounded.full}'
  streak-display:
    active-glyph: '{colors.flame}'
    at-risk-glyph: '{colors.amber}'
    broken-color: '{colors.ink-faint}'
    not-started-color: '{colors.ink-faint}'
    count-color: '{colors.ink}'
  add-composer:
    field-border: '1px solid {colors.line}'
    field-radius: '{rounded.sm}'
    button-background: '{colors.ink}'
    button-foreground: '{colors.surface}'
    error-color: '{colors.amber}'
  row-menu:
    background: '{colors.surface}'
    border: '1px solid {colors.line}'
    radius: '{rounded.sm}'
    shadow: '0 4px 12px rgba(28, 25, 23, 0.08)'
  archived-disclosure:
    summary-color: '{colors.ink-muted}'
    row-name-color: '{colors.ink-faint}'
  empty-state:
    text-color: '{colors.ink-muted}'
  error-state:
    text-color: '{colors.ink}'
    button-background: '{colors.ink}'
    button-foreground: '{colors.surface}'
---

# bmad-habit-demo — Design Spine

> Peer contract to `EXPERIENCE.md` (how it works). This file owns how it looks. Spines win on conflict with any mock or import.

## Brand & Style

A quiet instrument, not a motivational product. The user opens it once a day — usually in the evening — asks "is my streak alive?", and leaves within seconds. The surface stays calm and warm-neutral so the only things with chroma are the things that matter: a flame when a streak is alive today, amber when today's check-in is still open. Everything else — chrome, greys, type — recedes.

The identity has one hard stance: **honesty without anxiety**. The upstream requirements ban guilt modals, alarms, and manufactured urgency (PRD §5, FR-16); this spine enforces that at the token level. There is no red in the palette, no badge, no confetti. A broken streak looks quiet, not punished.

[ASSUMPTION: visual identity authored headless without stakeholder taste input. The state vocabulary (solid flame / hollow flame / grey 0 / grey dash, amber for At Risk) is fixed upstream; the warm-neutral palette, exact hex values, and scale are this document's inference. Light mode only for MVP — no upstream dark-mode requirement.]

## Colors

- **Paper (`{colors.paper}`)** — page background. Warm off-white; the app should feel like a notebook page, not a dashboard.
- **Surface (`{colors.surface}`)** — habit rows and popovers sit on white so rows read as discrete tappable objects against paper.
- **Ink (`{colors.ink}`)** / **Ink-muted (`{colors.ink-muted}`)** / **Ink-faint (`{colors.ink-faint}`)** — the text ramp: names in ink, state lines in ink-muted, quiet material (Broken `0`, Not Started dash, archived names) in ink-faint. Dimming a done row means switching the name to ink-muted — never dropping opacity, which would break contrast.
- **Line (`{colors.line}`)** — hairline borders on rows, fields, and popovers. The only separator; no shadows for hierarchy.
- **Flame (`{colors.flame}`)** — means exactly one thing: *alive today*. Solid flame glyph and filled check indicator on rows completed today. Never used for chrome, buttons, or emphasis elsewhere.
- **Flame-tint (`{colors.flame-tint}`)** — background of a row completed today; the "done" rest state.
- **Amber (`{colors.amber}`)** — means exactly one thing: *At Risk — yesterday's run is waiting on today's check-in*. Hollow flame glyph and At Risk state line. Also the color of validation messages, because the app's only "errors" are gentle corrections, not failures. Amber is encouragement, never alarm.
- **Focus (`{colors.focus}`)** — 2px keyboard focus ring, offset 2px, on every interactive element.
- **There is no red.** Broken is `{colors.ink-faint}` grey — a fact, not a wound. With no alarm color in the token set, alarm styling is structurally impossible downstream.

Contrast (all on `{colors.surface}` or `{colors.paper}`): ink ≈ 15:1, ink-muted ≈ 7:1, ink-faint ≈ 4.7:1, flame ≈ 4.8:1, amber ≈ 4.9:1 — every text/foreground token meets WCAG AA 4.5:1; flame and amber also clear the 3:1 non-text minimum for glyphs. Flame on flame-tint stays ≥ 4.5:1.

## Typography

One family — the system stack (`{typography.body.fontFamily}`). Two reasons, both load-bearing: NFR-3 (local-first, no network calls beyond the local API — webfonts cannot be fetched) and NFR-1 (one-second legibility — system fonts render with zero fetch latency).

Roles: `{typography.title}` for the "Today" header; `{typography.habit-name}` for row names; `{typography.state-line}` for the per-row state microcopy; `{typography.count}` for streak counts; `{typography.body}` for everything else (empty state, composer, menus).

**Counts always render with tabular numerals** (`font-variant-numeric: tabular-nums`): 12 → 13 must not jitter the row, and a 4-digit streak must align cleanly (NFR-2).

## Layout & Spacing

Single centered column, max-width 40rem, page gutter `{spacing.gutter}` (16px below 480px). One layout at every viewport — no breakpoint reflows; the list is the app.

4-based spacing scale (`{spacing.1}`–`{spacing.6}`). Rows separated by `{spacing.list-gap}`; row internal padding `{spacing.4}` inline, `{spacing.3}` block. The header sits `{spacing.6}` above the list; the add-composer and archived-disclosure sit `{spacing.5}` below the list.

## Elevation & Depth

Flat. Rows are hairline-bordered surfaces on paper — no resting shadows. The single exception: `row-menu` (the only floating element) carries `{components.row-menu.shadow}`. Depth never exceeds one level.

## Shapes

`{rounded.md}` on habit rows — soft enough to read as tappable cards. `{rounded.sm}` on fields, buttons, and the row menu. `{rounded.full}` on the check-indicator: the circle-to-checkmark is the product's one moment of ceremony. No other shapes.

## Components

Visual specs. Behavioral rules live in `EXPERIENCE.md.Component Patterns`.

- **header** — "Today" in `{typography.title}` `{components.header.title-color}`; beneath it the current local date in `{typography.state-line}` `{components.header.date-color}`. No icons, no actions.
- **habit-row** — `{components.habit-row.background}` card, `{components.habit-row.border}`, `{components.habit-row.radius}`, min-height `{components.habit-row.min-height}` (also the touch-target guarantee). Anatomy, left to right: check-indicator · emoji (when present) + name in `{typography.habit-name}` with state line beneath in `{typography.state-line}` · streak-display trailing. Done-today rows switch to `{components.habit-row.done-background}` with the name in `{components.habit-row.done-name-color}` — dimmed by token, not opacity. The trailing zone reserves width for 4-digit counts.
- **check-indicator** — `{components.check-indicator.size}` circle. Not done today: 1.5px `{components.check-indicator.stroke}` outline, empty. Done today: filled `{components.check-indicator.done-fill}` with a `{components.check-indicator.done-glyph}` checkmark. This is the FR-6 "unmistakable at a glance" mark.
- **streak-display** — trailing glyph + count cluster; count in `{typography.count}` `{components.streak-display.count-color}`, tabular. Per state: Active = solid flame `{components.streak-display.active-glyph}` + count; At Risk = hollow (outline) flame `{components.streak-display.at-risk-glyph}` + count; Broken = `0` in `{components.streak-display.broken-color}`, no flame; Not Started = `—` dash in `{components.streak-display.not-started-color}`, no count. Four silhouettes — solid flame, hollow flame, numeral, dash — remain distinct in grayscale (FR-23).
- **add-composer** — collapsed: a full-width ghost row reading "+ Add habit" in `{colors.ink-muted}`. Expanded: name field + optional emoji field (`{components.add-composer.field-border}`, `{components.add-composer.field-radius}`) and an "Add" button (`{components.add-composer.button-background}` / `{components.add-composer.button-foreground}`). Validation message in `{components.add-composer.error-color}` beneath the name field.
- **row-menu** — 44px "⋯" button at the row's trailing edge (after streak-display); opens a two-item popover (`Rename`, `Archive`) styled per `{components.row-menu}` tokens.
- **archived-disclosure** — collapsed summary line "Archived (n)" in `{components.archived-disclosure.summary-color}`; expanded rows show emoji + name in `{components.archived-disclosure.row-name-color}` with an "Unarchive" text button. No streak display on archived rows.
- **empty-state** — one sentence in `{typography.body}` `{components.empty-state.text-color}`, centered above the add-composer. No illustration.
- **error-state** — replaces the list when the local API is unreachable: one sentence in `{components.error-state.text-color}` + "Retry" button (`{components.error-state.button-background}` / `{components.error-state.button-foreground}`).

## Do's and Don'ts

| Do | Don't |
|---|---|
| Reserve `{colors.flame}` for "alive today" and `{colors.amber}` for At Risk — nothing else | Introduce red, or reuse the accents for chrome, links, or emphasis |
| Keep Broken and Not Started in quiet greys; let copy lead | Style Broken as an alert, badge, or countdown |
| Dim done rows by switching tokens (ink → ink-muted) | Dim with opacity — it silently breaks contrast |
| System font stack, tabular numerals on counts | Load webfonts or icon fonts (NFR-3 forbids the fetch) |
| Hairline borders for separation; shadow only on `row-menu` | Use elevation as hierarchy |
| Reserve trailing width for 4-digit counts | Let a 1000-day streak truncate or wrap the row (NFR-2) |
| Keep every state legible in grayscale (shape + label) | Encode any state by color alone (FR-23) |
| One column, 40rem, at every viewport | Add breakpoint-specific layouts or a second column |
