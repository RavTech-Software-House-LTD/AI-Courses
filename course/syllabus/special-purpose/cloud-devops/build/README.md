# Cloud & DevOps Engineering — 2-page print syllabus generator

Builds `../RavTech-Cloud-DevOps-Engineering-Syllabus-10-Modules-EN-print.html`, and from it
the 2-page PDF. A beginner-level, 160-hour course: **10 modules × 16 h**.

- `content.py` — **all course content as data.** Edit here, never in the generated HTML.
  `MODULES` holds the ten modules (`num`, `phase`, `pc` phase-colour class, `title`,
  `topics[]`, `ai` — the one-line "AI thread"). `PHASES` drives the lifecycle table on
  page 1. Then `INTRO`, `MODULE_BUILD`, `TOOLKIT`, `FIT`, `NOTFIT`, `DELIV`, `COST_NOTE`.
- `build.py` — composes the two pages. Its CSS and page skeleton are forked from
  `course/syllabus/build-syllabus-print/build.py` so this syllabus and the Agentic
  Engineering one read as a matched pair.

## Provenance of the content

Modules 3–10 are translated from a Hebrew reference syllabus for the short (8 × 180 min)
version of this course and **expanded** to 16-hour depth. That file is **read-only and must
never be modified**:

    …/metivta-cloud-devops-course/task-api/docs/syllabus.html

Modules 1–2 (AI) and module 9 (Kubernetes & EKS) are new. Reference sessions 6 and 7 are
merged into module 8 (Infrastructure as Code & Continuous Delivery) to keep the count at
ten. The output carries **no Metivta branding or naming** — it is a RavTech course.

## The 160 hours

`MODULE_HOURS = 16` is the single source; `10 × 16 = 160`. It renders in the masthead
STRUCTURE and TOTAL cells, the curriculum table header, and a `16 h` pill per row.

## Regenerate

    python3 build.py
    # file:// is blocked for Playwright CLI, so serve the folder:
    python3 -m http.server 8899 --bind 127.0.0.1 \
      --directory course/syllabus/special-purpose/cloud-devops &
    npx playwright-cli open "http://127.0.0.1:8899/RavTech-Cloud-DevOps-Engineering-Syllabus-10-Modules-EN-print.html"
    npx playwright-cli run-code "async(page)=>{await page.pdf({path:'<abs>.pdf',printBackground:true,preferCSSPageSize:true});}"

## The 2-page constraint

Hand-balanced to exactly two Letter pages. After any content change, re-measure before
shipping — each `.page` must stay under **980px at 741px content width**:

    npx playwright-cli run-code "async(p)=>{await p.emulateMedia({media:'print'});await p.setViewportSize({width:741,height:1000});return await p.evaluate(()=>[...document.querySelectorAll('.page')].map(e=>Math.round(e.getBoundingClientRect().height)))}"

Current headroom is thin: page 1 sits at 980, page 2 at 973. **Cut content before reducing
type size** — the base is 7.8pt and the curriculum table 7.2pt.

Two traps worth knowing:

- **Phase chips can overflow the Module column** and print on top of the topics text. After
  renaming a phase, assert every `.ctag` right edge is inside its cell.
- **Keep `<meta charset="utf-8">`.** Without it the page is served as windows-1252 and every
  em-dash and middot renders as mojibake.

Verify the PDF, not just the HTML: exactly 2 pages, every module title and topic present
(compare with non-alphanumerics stripped — em-dashes and arrows otherwise give false
misses), ten `16 h` pills, and zero `â€` / `Â·` / `Ã` in the extracted text.
