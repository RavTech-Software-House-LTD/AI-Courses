---
paths: ["src/styles/**", "src/components/**"]
---

# Styling and presentational components

<!-- Path-scoped to the UI layer. Loads when a component or stylesheet is read. -->

- Every design value is read through `var(--token)` from
  `src/styles/tokens.css` (AD-11). **No hex, rgb, or px literal** in any other
  stylesheet — the only literals allowed are structural (`0`, `1px` hairline,
  layout keywords). The `post-edit-check` hook flags a hex literal outside
  `tokens.css`.

  ```css
  /* Bad */  .detail { background: #FFFFFF; padding: 24px; }
  /* Good */ .detail { background: var(--colors-surface-detail); padding: var(--spacing-detail-pane-padding); }
  ```

- Light mode only: no `prefers-color-scheme` block, no dark tokens, no
  breakpoints. Flat surfaces — no `box-shadow`, no gradients.
- Components are presentational (AD-6): no `useState` for anything another
  component can observe, no port access, no byte reads, no effects that
  dispatch. `App.tsx` owns the store and the resolution effect.
- The tree is a WAI-ARIA Treeview (AD-10): `role="tree"` on the list,
  `role="treeitem"` + `aria-level` per row, `aria-expanded` on folders,
  `aria-selected` on the selected file, children in `role="group"`.
- Indent is a depth *count* handed to CSS (`--tree-depth`); never compute
  pixels in a component.
