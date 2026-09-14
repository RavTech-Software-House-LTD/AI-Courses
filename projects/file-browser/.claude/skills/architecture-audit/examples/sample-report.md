# Architecture audit — 2026-09-09 · scope: all

| Check | Result |
| --- | --- |
| AD-2 port boundary | PASS |
| AD-6 presentational components | PASS |
| AD-11 token-only styling | **FAIL** (1) |
| AD-12 no network / storage / writes | PASS |
| AD-18 `kind` discriminant | PASS |
| AD-22 adapter parity (`npm test`) | PASS — 26 checks |
| Layer boundary (`src/lib` upward imports) | **FAIL** (1) |
| `npm run lint:strict` | PASS |

## Findings

- `src/styles/detail.css:24` · AD-11 · `background: #FFFFFF;` → `background: var(--colors-surface-detail);`
- `src/lib/format.ts:15` · layer · `import { version } from 'react'` → remove; the core never imports the renderer (see `src/lib/CLAUDE.md`)

## Summary

2 findings across 2 decisions; gates green; fix both before the next commit.
