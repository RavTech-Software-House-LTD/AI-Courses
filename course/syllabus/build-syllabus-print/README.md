# Agentic Engineering — 2-page print syllabus generator

Builds `../special-purpose/agentic-developement/RavTech-Agentic-Engineering-Syllabus-10-Modules-EN-print.html` (and, via
Playwright, the 2-page PDF) from the full landing page
`../RavTech-Agentic-Engineering-Syllabus-10-Sessions-EN.html`.

- `topicgen.py` — extracts the 10 modules and their 181 theory bullets from the landing
  page and reduces each bullet to a clean clause-boundary topic label. The landing page is
  the single source of truth for module titles, tags, topics and the 8-level table.
- `blocks.py` — **currently unused.** Hand-condensed Live demo / Lab / Homework / Outcome
  lines per session, kept from the earlier card layout in case those blocks are wanted back.
- `build.py` — composes the 2-page print HTML: page 1 overview (intro, 8-level table,
  deliverables, fit, toolkit), page 2 the full curriculum as a single table of the ten
  modules and their topics. Front matter is condensed inline in this file.

## Regenerate

    python3 build.py
    # then, from the repo root, with the folder served over HTTP (file:// is blocked):
    python3 -m http.server 8899 --bind 127.0.0.1 --directory course/syllabus/special-purpose/agentic-developement &
    npx playwright-cli open "http://127.0.0.1:8899/RavTech-Agentic-Engineering-Syllabus-10-Modules-EN-print.html"
    npx playwright-cli run-code "async(page)=>{await page.pdf({path:'<abs>/RavTech-Agentic-Engineering-Syllabus-10-Modules-EN-print.pdf',printBackground:true,preferCSSPageSize:true});}"

## The page constraint

The layout is hand-balanced to exactly two Letter pages. After any content change,
re-measure before shipping — each `.page` must stay under 980px at a 741px content width:

    npx playwright-cli run-code "async(p)=>{await p.emulateMedia({media:'print'});await p.setViewportSize({width:741,height:1000});return await p.evaluate(()=>[...document.querySelectorAll('.page')].map(e=>Math.round(e.getBoundingClientRect().height)))}"

Cut content before reducing type size — the base is 7.8pt (curriculum table 7.6pt).

## Terminology

The course unit is a **module**, not a session — matching the sibling
`special-purpose/cloud-devops` syllabus. The word "session" survives only where it means a
*Claude Code session* (“Anatomy of a session”, “Subscribing to another session going idle”);
do not sweep those.
