---
name: a11y-audit
description: Audit file-browser's sidebar tree against the WAI-ARIA Treeview pattern (AD-10) — role=tree/treeitem/group, aria-level, aria-expanded, aria-selected, accessible names, and the keyboard interaction gap left by cut story 1.7. Use when asked about accessibility, ARIA, screen readers, or keyboard navigation of the tree.
allowed-tools: Read, Grep, Glob, Bash(npx playwright-cli *)
---

<!-- Shipped by the a11y-toolkit PLUGIN (Level 5 "Plugins"): same SKILL.md format,
     but versioned and distributable — install/disable/uninstall as one unit. -->

# WAI-ARIA treeview audit

1. Read `src/components/SidebarTree.tsx` and `src/components/TreeRow.tsx`.
2. Check, and quote the line for each: `role="tree"` with `aria-label` on the
   list · `role="treeitem"` + `aria-level` on every row · `aria-expanded` on
   folders only · `aria-selected` on the selected file only · children inside
   `role="group"` · an accessible name on the type icon.
3. Note the known gap: keyboard navigation (story 1.7, NFR-4) was cut — no
   `tabIndex`, no `onKeyDown`, `focusedPath` unused. Say what the APG pattern
   requires (roving tabindex; ↑↓ move, → expands, ← collapses, Enter selects).
4. If the dev server is running, capture `npx playwright-cli snapshot` and
   confirm the accessibility tree shows `tree "Folder tree"` with `treeitem`s.

Output: a checklist with ✓/✗ per item, the gap in one paragraph, no code.
