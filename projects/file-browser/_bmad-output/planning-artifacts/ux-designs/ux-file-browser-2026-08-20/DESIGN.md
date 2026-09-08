---
name: File Browser
description: macOS Finder-inspired two-pane file browser demo. Light mode only, browser-native chrome, no accounts or persistence.
status: draft
updated: 2026-08-20
sources:
  - _bmad-output/planning-artifacts/briefs/brief-file-browser-2026-08-20/brief.md
  - _bmad-output/planning-artifacts/prds/prd-file-browser-2026-08-20/prd.md
colors:
  surface-app: '#FFFFFF'
  surface-sidebar: '#F5F5F7'
  surface-detail: '#FFFFFF'
  surface-toolbar: '#F6F6F8'
  border-hairline: '#D2D2D7'
  text-primary: '#1D1D1F'
  text-secondary: '#636366'
  text-disabled: '#AEAEB2'
  accent-selected: '#0A84FF'
  surface-selected: '#D9E8FF'
  surface-selected-inactive: '#E8E8ED'
  surface-hover: '#ECECEE'
  icon-folder: '#7DABF8'
  icon-file: '#9A9AA0'
  icon-image: '#63B76C'
  focus-ring: '#0A84FF'
  destructive: '#D70015'
typography:
  toolbar-title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: 13px
    fontWeight: '600'
    lineHeight: '1.3'
  tree-item:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: 13px
    fontWeight: '400'
    lineHeight: '1.4'
  tree-item-folder:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: 13px
    fontWeight: '500'
    lineHeight: '1.4'
  file-name-heading:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: 15px
    fontWeight: '600'
    lineHeight: '1.3'
  section-heading:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: 11px
    fontWeight: '600'
    lineHeight: '1.3'
    letterSpacing: 0.04em
  detail-label:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: 12px
    fontWeight: '400'
    lineHeight: '1.4'
  detail-value:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: 13px
    fontWeight: '400'
    lineHeight: '1.5'
  empty-state:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: 13px
    fontWeight: '400'
    lineHeight: '1.5'
rounded:
  sm: 4px
  md: 6px
  lg: 10px
  full: 9999px
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '5': 24px
  '6': 32px
  sidebar-width: 260px
  row-height: 28px
  toolbar-height: 44px
  detail-pane-padding: '{spacing.5}'
components:
  toolbar:
    background: '{colors.surface-toolbar}'
    border-bottom: '1px solid {colors.border-hairline}'
    height: '{spacing.toolbar-height}'
    title-typography: '{typography.toolbar-title}'
  folder-picker-button:
    background: '{colors.surface-app}'
    border: '1px solid {colors.border-hairline}'
    radius: '{rounded.sm}'
    padding-inline: '{spacing.3}'
    typography: '{typography.toolbar-title}'
    hover-background: '{colors.surface-hover}'
    active-background: '{colors.surface-selected-inactive}'
    focus-outline: '{components.focus-outline}'
  tree-row:
    height: '{spacing.row-height}'
    padding-inline: '{spacing.3}'
    typography: '{typography.tree-item}'
    icon-folder-color: '{colors.icon-folder}'
    icon-file-color: '{colors.icon-file}'
    icon-image-color: '{colors.icon-image}'
  tree-row-hover:
    background: '{colors.surface-hover}'
    radius: '{rounded.sm}'
  tree-row-selected:
    background: '{colors.surface-selected}'
    radius: '{rounded.sm}'
    text-color: '{colors.text-primary}'
  tree-row-selected-inactive:
    background: '{colors.surface-selected-inactive}'
    radius: '{rounded.sm}'
  disclosure-triangle:
    size: 10px
    color: '{colors.text-secondary}'
    rotate-expanded: 90deg
  detail-pane:
    background: '{colors.surface-detail}'
    padding: '{spacing.detail-pane-padding}'
    heading-typography: '{typography.file-name-heading}'
  metadata-row:
    label-typography: '{typography.detail-label}'
    label-color: '{colors.text-secondary}'
    value-typography: '{typography.detail-value}'
    value-color: '{colors.text-primary}'
    gap: '{spacing.2}'
  section-heading:
    typography: '{typography.section-heading}'
    color: '{colors.text-secondary}'
    margin-top: '{spacing.5}'
    margin-bottom: '{spacing.2}'
  exif-block:
    background: '{colors.surface-sidebar}'
    radius: '{rounded.md}'
    padding: '{spacing.4}'
    border: '1px solid {colors.border-hairline}'
  empty-state:
    typography: '{typography.empty-state}'
    color: '{colors.text-secondary}'
  browser-fallback-badge:
    background: '{colors.surface-selected-inactive}'
    color: '{colors.text-secondary}'
    radius: '{rounded.full}'
    padding-inline: '{spacing.2}'
  focus-outline:
    color: '{colors.focus-ring}'
    width: 2px
    offset: 2px
  # spec-image-preview — a components.* entry, per AD-11's own rule that such
  # values are declared here rather than transcribed into tokens.css as new
  # primitives. No new color/spacing/rounded token was added for this pane;
  # it reuses surface-detail, border-hairline, and detail-pane-padding.
  image-preview-pane:
    background: '{colors.surface-detail}'
    border-left: '1px solid {colors.border-hairline}'
    padding: '{spacing.detail-pane-padding}'
    object-fit: 'contain, capped at natural pixel size — never upscaled'
---

## Brand & Style

File Browser is a course-assignment demo, not a product with a brand to build. Its one design job is to look and feel like something the grader already trusts: a native macOS Finder-style file explorer, rendered in the browser. Familiarity *is* the polish signal here — nothing about the visual language should announce itself. No hero moments, no marketing color, no illustration. The bar is "a reasonable person would believe this is a real file manager," not "this looks like a startup landing page."

The posture is quiet utility: neutral grays, a light sidebar against a white content pane, hairline dividers, small system-leaning type, and the restrained blue Apple uses for selection state. Every visual decision should trace back to "how would Finder do this," because the instrument being demonstrated is the browser's file-reading capability, not the interface around it. [ASSUMPTION] Interpreting "macOS Finder-like" as visual/interaction language only — this is a web app, not a native macOS window, so no traffic-light buttons, no OS-level window chrome, no vibrancy/blur effects that depend on a real windowing system.

## Colors

The palette is Finder's: light neutral grays for structure, white for content, one blue for "this is selected."

- **App White (`{colors.surface-app}`)** is the base canvas — the detail pane and the overall app background.
- **Sidebar Gray (`{colors.surface-sidebar}`)** distinguishes the tree pane from the detail pane, matching Finder's slightly-tinted sidebar against its white content area. Also used as the EXIF block background to read as a "recessed" inset panel.
- **Toolbar Gray (`{colors.surface-toolbar}`)** is a hair darker than the sidebar, for the top bar that holds the folder-picker trigger and current folder name.
- **Hairline (`{colors.border-hairline}`)** separates the sidebar from the detail pane and underlines the toolbar. Used at the lowest weight that still reads as a boundary — 1px, no shadow.
- **Ink (`{colors.text-primary}`)** is body and label text — near-black, not pure black, matching system label color.
- **Secondary Ink (`{colors.text-secondary}`)** is metadata labels, empty-state copy, and disclosure triangles — deliberately muted so field values (in Ink) stand out against their labels. Contrast target: ≥ 4.5:1 (WCAG AA, normal text) against both `{colors.surface-app}` (measured ~6:1) and `{colors.surface-sidebar}` (measured ~5.5:1) — the latter is the load-bearing pair, since this token labels every row inside the EXIF block (`{components.exif-block}`), which sits on the sidebar-tinted background.
- **Selection Blue (`{colors.accent-selected}`)** is the single chromatic accent — reserved for focus rings and the disclosure triangle's expanded state. It is *not* used as a fill; the fill for a selected row is the paler **Selected Wash (`{colors.surface-selected}`)**, matching Finder's light-blue row highlight rather than a solid blue block.
- **Inactive Selected Wash (`{colors.surface-selected-inactive}`)** is a neutral gray fill for a row that is selected but the tree has lost keyboard focus (e.g., focus moved to the detail pane) — mirrors Finder's own "selected but not focused" gray state.
- **Icon tints** (`{colors.icon-folder}`, `{colors.icon-file}`, `{colors.icon-image}`) give folders, generic files, and image files a distinct at-a-glance color in the tree, echoing Finder's colored folder glyphs against gray document glyphs.
- **Destructive (`{colors.destructive}`)** is reserved for the rare error state (e.g., a picker permission failure) — never used decoratively.

Avoid: gradients, drop shadows as color, multiple chromatic accents, dark surfaces (light mode only — no dark-mode token pairs are defined for MVP, confirmed decision, not an oversight).

[ASSUMPTION] Exact hex values are inferred from Apple's system palette (Finder sidebar gray, Apple system blue) since no brand palette was supplied upstream — treat as a reasonable starting point, not a pixel-perfect Finder clone.

## Typography

One font role family, sized down to fit a dense, information-forward UI — matching Finder's small, efficient type rather than a marketing type scale. [ASSUMPTION] Exact family/scale below is inferred; nothing upstream specified typography.

All `typography` roles below share the system font stack (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`) so the app inherits the visiting OS's native system font where available, falling back gracefully elsewhere.

- `{typography.toolbar-title}` — the folder-picker trigger label and current folder name in the top bar.
- `{typography.tree-item}` / `{typography.tree-item-folder}` — sidebar row labels; folders render one weight heavier than files, the only weight distinction in the tree (no size distinction).
- `{typography.file-name-heading}` — the selected file's name at the top of the detail pane, the largest text in the app.
- `{typography.section-heading}` — small tracked-out caps labeling detail-pane groups ("FILE INFO", "IMAGE", "EXIF") — directly mirrors Finder's Inspector panel section labels.
- `{typography.detail-label}` / `{typography.detail-value}` — metadata row label/value pairs; label in secondary ink, value in primary ink.
- `{typography.empty-state}` — centered copy for the no-selection and no-folder states.

No display type, no italics, no all-caps body text (caps reserved for `{typography.section-heading}` only).

## Layout & Spacing

Two-pane split at rest: a fixed-width sidebar (`{spacing.sidebar-width}`, 260px) and a fluid detail pane filling the remainder — matching Finder's fixed-sidebar-plus-flexible-content proportion. A slim toolbar (`{spacing.toolbar-height}`) spans the full width above both panes. **spec-image-preview:** for an image selection, a third fluid region — the image preview pane (`{components.image-preview-pane}`) — opens to the right of the detail pane, and the two split the remaining width evenly; it is absent (not collapsed, not zero-width — unmounted) for every other selection, so the detail pane reclaims the full remainder.

Spacing scale is the standard 4px-based ramp (`{spacing.1}` through `{spacing.6}`): 4 / 8 / 12 / 16 / 24 / 32px. Tree rows use `{spacing.3}` horizontal padding and a fixed `{spacing.row-height}` (28px) height — dense enough to show a deep tree without scrolling constantly, matching Finder's list-view row height. The detail pane uses `{spacing.detail-pane-padding}` (24px) as its outer padding, with `{spacing.2}` between a metadata row's label and value, and `{spacing.5}` above each section heading to separate metadata groups.

Single fixed desktop-oriented layout — no responsive breakpoints are defined. [ASSUMPTION] This is a screen-shared course demo run on a laptop/desktop; no mobile layout was requested and none is defined.

## Elevation & Depth

Flat, like Finder. No drop shadows anywhere in the app chrome — panes are distinguished by tone (`{colors.surface-sidebar}` vs `{colors.surface-app}`) and a single hairline border, never by shadow. The EXIF block (`{components.exif-block}`) is the one place *within a pane* depth is implied, and even there it's a tonal inset (background + hairline border) rather than a shadow — it should read as "recessed," not "floating." The image preview pane (`{components.image-preview-pane}`) is flush with the detail pane's own `{colors.surface-detail}`, separated only by the same hairline the sidebar already uses against the detail pane — a second pane boundary, not a second depth idiom.

## Shapes

Corners stay tight and utilitarian: `{rounded.sm}` (4px) on tree-row hover/selection highlights — enough to soften the highlight block without turning it into a pill. `{rounded.md}` (6px) on the EXIF inset panel. `{rounded.lg}` (10px) is reserved but unused in MVP (available for a future modal/dialog if one is added). `{rounded.full}` is used once, on the browser-fallback badge, the only pill-shaped element in the app — its roundness signals "status chip," distinct from every other rectangular surface.

## Components

Visual reference: [mockups/key-empty-state.html](mockups/key-empty-state.html) (toolbar + folder-picker button + empty-state, at rest) and [mockups/key-file-selected-exif.html](mockups/key-file-selected-exif.html) (full token set applied — tree rows, detail pane, metadata rows, EXIF block).

- **Toolbar** (`{components.toolbar}`) — Full-width bar above the two-pane layout. Holds the folder-picker button and, once a folder is picked, the selected folder's name in `{typography.toolbar-title}`. [ASSUMPTION] Toolbar placement for the folder-picker trigger is inferred — the PRD specifies the trigger's *behavior* (FR-1) but not its on-screen location; a Finder-style top toolbar is the most native-feeling placement.
- **Folder-picker button** (`{components.folder-picker-button}`) — The app's only button and its entry point. Bordered, flat, `{rounded.sm}` corners, sitting in the toolbar. Rest state uses `{colors.surface-app}`; hover uses `{colors.surface-hover}`; active/pressed uses `{colors.surface-selected-inactive}`; focus shows `{components.focus-outline}`. Label reads "Choose Folder" before a pick, "Choose a Different Folder" after (exact copy per `EXPERIENCE.md.Voice and Tone`).
- **Sidebar tree row** (`{components.tree-row}`) — One row per file/folder entry. Folder rows show a disclosure triangle (`{components.disclosure-triangle}`) at the leading edge, then a tinted folder icon, then the name in `{typography.tree-item-folder}`. File rows omit the triangle, show a file or image icon (`{colors.icon-file}` / `{colors.icon-image}`), and the name in `{typography.tree-item}`. Nested rows indent by `{spacing.4}` per depth level, unbounded (no depth limit).
- **Disclosure triangle** (`{components.disclosure-triangle}`) — Small chevron/triangle glyph, `{colors.text-secondary}` at rest, rotates 90° and does not change color on expand (matches Finder's understated triangle, not the blue accent).
- **Detail pane** (`{components.detail-pane}`) — Right-hand content area. File name in `{typography.file-name-heading}` at the top, followed by metadata rows grouped under `{components.section-heading}` labels.
- **Metadata row** (`{components.metadata-row}`) — Label/value pair, label left-aligned in `{colors.text-secondary}`, value right-aligned or stacked below in `{colors.text-primary}` (implementer's choice; consistent within the pane).
- **EXIF block** (`{components.exif-block}`) — Inset panel nested inside the detail pane, appears only for image files with at least one EXIF field present. Contains its own metadata rows for camera make/model, date taken, GPS. When no EXIF data exists, this entire block is omitted — no empty panel, no placeholder text (see EXPERIENCE.md state patterns).
- **Empty state** (`{components.empty-state}`) — Centered text in the detail pane when no file is selected, and in the sidebar area before a folder is picked. [ASSUMPTION] Exact copy is drafted in EXPERIENCE.md's Voice and Tone section, not fixed here.
- **Browser-fallback badge** (`{components.browser-fallback-badge}`) — Small pill, shown only when the app has fallen back to the `webkitdirectory` input because File System Access API is unsupported. Signals "you're in the fallback path," not an error.
- **Image preview pane** (`{components.image-preview-pane}`) *(spec-image-preview)* — Third region, right of the detail pane, mounted only for a jpg/png selection (the same `fileKind` test the EXIF block and tree icons use). Same `{colors.surface-detail}` background as the detail pane, separated from it by a `{colors.border-hairline}` divider, with `{spacing.detail-pane-padding}` outer padding. Renders the selected file as an `<img>`, `object-fit: contain`, capped at its natural pixel size — it shrinks to fit but is never upscaled. No zoom, pan, rotate, or fullscreen; unsupported formats and unreadable/undecodable bytes render nothing, never a broken-image icon.

## Do's and Don'ts

| Do | Don't |
|---|---|
| One chromatic accent (`{colors.accent-selected}`), used only for selection/focus | Introduce a second accent color for icons, buttons, or states |
| Tonal separation between sidebar and detail pane (`{colors.surface-sidebar}` vs `{colors.surface-app}`) | Add drop shadows or elevation to imply the split |
| Small, dense, system-leaning type sized for a metadata-heavy UI | Use display type or marketing-scale headlines anywhere |
| Omit the EXIF block entirely when no EXIF data exists | Render an empty "No EXIF data" panel or error message |
| Flat surfaces, hairline borders only | Gradients, glows, skeuomorphic textures |
| Light mode only, per confirmed decision | Add a dark-mode toggle or dark token pairs for MVP |
| Scale the preview image with `object-fit: contain`, capped at its natural pixel size | Add zoom, pan, rotate, or fullscreen to the image preview pane |
| Render nothing in the image preview pane when the bytes are unreadable or undecodable | Show a broken-image icon or error text in the image preview pane |
