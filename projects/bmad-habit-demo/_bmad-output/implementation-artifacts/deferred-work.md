# Deferred Work

## Deferred from: code review of story-1.1 (2026-07-06)

- **SPA fallback masks missing static assets as 200 HTML** [api/src/http/app.ts:19] — In production static-serving, any non-`/api` GET that `express.static` doesn't serve returns `index.html` with status 200, including requests for real-but-missing hashed asset bundles (e.g. `/assets/app.abc123.js`). A missing/renamed bundle yields `200 text/html` instead of `404`, surfacing in the browser as a confusing "unexpected token '<'" with no server-side signal. Deferred: standard SPA tradeoff, low priority, production-static path only.
