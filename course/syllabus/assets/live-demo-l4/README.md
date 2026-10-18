# live-demo-l4 — Level 4 live demo (slides 30–45)

`timeline.json` here is the self-contained build input for `../../RavTech-L4-Live-Demo.html`. It is an IDE
replica of Claude Code, with one chapter per Level 4 slide. The chapter `id` equals the slide's `data-demo`.
Every Claude turn, TUI screen and shell output comes from a real capture (Claude Code 2.1.300, Opus 5.5,
2026-10-15). Each file body that changes during the demo is inlined as a `file.write`. Images are the JPEGs
in this folder, referenced by basename.

| Chapter | Slide | Source |
| --- | --- | --- |
| `l4-spec-compounding` | 30 | `ls`; a trusted `claude` relaunch banner; the current `CLAUDE.md` §1/§2/§5 |
| `vibe-coding` | 31 | A real headless run of `add a pdf viewer so the app can show pdf files` (121 s, 7 files), with its `post-edit-check` hook blocks and the Chromium shot `31-vibe-pdf-selected.jpg`; then reset and `ls _bmad-output/planning-artifacts` |
| `spec-ears` | 32 | `grep -n ASSUMPTION` / `sed -n 74,98p` on the PRD |
| `intent-first` | 33 | Opens `spec-image-preview.md` at its frontmatter and frozen block. Then runs real headless `/bmad-spec` for the PDF viewer in a fresh session: one turn writes `_bmad-output/specs/spec-pdf-viewer/` and asks 3 open questions, and the second turn answers them. Opens the final `SPEC.md`. Ends with a reset (`rm -rf _bmad-output/specs`). |
| `bmad-team` | 34 | `config.toml`, `head -15 manifest.yaml`, and an interactive TUI turn (2 permission prompts, box-table answer) |
| `bmad-install` | 35 | `manifest.yaml`, `ls _bmad`, `config.user.toml` header, skill counts 29 / 33 |
| `bmad-pipeline` | 36 | `find _bmad-output -name '*.md'`, `epics.md`, `sprint-status.yaml` |
| `bmad-four-phases` | 37 | the `bmad-help.csv` one-liner, then interactive `/bmad-help` |
| `phase-analysis` | 38 | In a fresh session, Mary takes three real headless turns. Turn 1 (`/bmad-agent-analyst` routes to CB, reads the brief and code, and backgrounds a research subagent) ends twice: 48 s for the main turn, then 12 s for the research notification. In turn 2 (Fast path) her shell function is blocked, so she retries it as an `&&` chain. Turn 3 marks the brief final. Then the final `brief.md` and `git diff --stat` + commit `c0d67a9`. |
| `phase-planning` | 39 | John's three real turns in a fresh session: PRD Update → `addendum.md` + reconcile/rubric reviewers → the page-count blocker answered (a) → final. Then the real `grep -n "^#### FR-"` (FR-7 :102 · FR-5 :119 · FR-6 :131) and commit `b4080bf`. Then Sally's three turns in a fresh session (UX Update → Fast path → finalize), the `EXPERIENCE.md` "Pages" row, and commit `796bb4b`. |
| `phase-solutioning` | 40 | Winston's two real turns in a fresh session. Each is split at its background-agent notification turns, with real durations, and the done clock comes from task completion times. Turn 1 reads the spine, PRD/UX and code, backgrounds a web check, and finds AD-21's "no object URLs" already stale. Turn 2 makes 62 spine edits and a lint, launches 5 background review lenses that return one by one, fixes the high findings, and marks the spine final. Then the real `grep -n "^### AD-2[1-7]"` (new AD-24…AD-27) and commit `2aedf9e`. Then John's five CE turns: the inventory, then Epic 3 with two stories, where viewer-first is recorded as a declared deviation from AD-27. Then the Epic 3 grep (`epics.md:619/625/700`) and commit `cdf5c62`. |
| `sprint-planning` | 41 | Amelia's two real turns in a fresh session. The readiness gate returns CONCERNS. The script's dry run would reopen cut story 1.7, so she asks first; on "A." she hand-adds the four Epic 3 lines and re-checks. Then the real grep (`sprint-status.yaml:54–57`) and commit `ee1425a`. |
| `bmad-build` | 42 | `/bmad-build story 3.1` in a fresh session. CL compiles `epic-3-context.md`. PL writes the spec (`route: 'dispatch'`) and stops at the size gate + CHECKPOINT 1, then the draft's `<frozen-after-approval>` block is shown. After approval, IM runs via the named subagent `impl-3-1` (the `.claude/` edits are refused and land in `deferred-work.md`). RV runs Blind Hunter · Edge Case Hunter · Verification Gap in parallel, and the patches go back through SendMessage. PR: spec `done`, story → `review`, commit `3a16384`. Then `git show --stat` (18 files), `npm run check` (PASS 29), the unsandboxed `<iframe>` in `PreviewPane.tsx`, and the app in Chrome (`42-pdf-viewer.jpg`, toolbar `1 / 3`). |
| `build-auto` | 43 | `/bmad-build-auto story 3.2`, unattended, in a fresh session. It **HALTs `blocked`** before planning and writes a result file with its unanswered questions, because no demo PDFs or hand-recorded counts exist yet. The presenter's real answer follows: commit `3035555`, then 4 demo PDFs from 3 producers plus `expected.json`, commit `c309fd5`. A second unattended run (30 min) writes the spec, then subagent `impl-3-2` adds a dependency-free reader and 8 synthesized edge PDFs (Claude Code refuses its `.claude/` edits). Review runs four layers, including Intent Alignment, then commit `3536bf8`. After it: `npm run check` (PASS 141), sprint-status (3.1 and 3.2 `done`), and the app showing **PDF › Pages 3** (`43-pdf-page-count.jpg`). |
| `compounding-loop` | 44 | One interactive TUI session: red patch → `/plan` → plan feedback + shift+tab → `core-dev` (background) → Stop hook → `! npm test` → `layer-reviewer` → `/codify` → compare → reset |
| `l4-homework` | 45 | The pipeline copy's recap, verbatim: `git log --oneline` (11 commits), `61 files changed, 4541 insertions(+), 466 deletions(-)`, `git diff --stat -- _bmad-output`, the Epic 3 sprint lines, and `npm run check` → PASS 29 + PASS 141. Then the 1-page PDF (`43-pdf-page-count-1page.jpg`, Pages 1) and the homework caption. |

## Chapter length policy

Most chapters run 30–60 s at 1×. Five run longer, by the user's choice: the BMAD phase chapters 39, 40, 42 and 43, and
the compounding loop on slide 44. These may run about 100 s or more, untrimmed: every real tool row and message stays, and
only playback speed is raised (faster typing, streaming and tool rows). The presenter pauses where needed.
The build's "over 75 s" warning on these chapters is expected.

## Deviations from the slide notes, driven by what real Claude Code did

- **34/35:** `head -12 manifest.yaml` stops before `bmm`, so the demo uses `head -15`. `config.user.toml` is installer-managed: it is regenerated on install, so it is **not** "never overwritten". The repo has 5 personas; Murat (TEA) is not installed.
- **37:** `phase` has four values (`2-planning`, `plan`, `ship`, `anytime`).
- **44:** `/codify` wrote to `.claude/rules/sources.md` §1 (lines 26–47), not to `architecture.md` §5.
  - The plan was approved through plan-dialog option 3 + shift+tab, which also switched the mode to auto.
  - Both agents ran in the background, so no sub-rows are drawn.
  - The reset is `git checkout .claude/rules/sources.md`.
- **31:** each Edit's Update() view is replayed from the session's own Edit inputs over the pristine files. The
  converter located edits in the *final* file, so its line numbers drifted by 1–2 and it gave up on files edited
  twice. The replayed `App.tsx:200` matches the `post-edit-check` hook's report.
- **33:** the reset is really run in a copy. The player has no delete event, so the emptied `_bmad-output/specs/`
  row stays in the tree, collapsed, for the rest of the demo.
- **38–43 (pipeline):** one copy, every stage committed, so these chapters chain. The commit commands are shown
  without the capture's `-c user.name=… -c user.email=…` identity flags; the output is unchanged. Mary's background
  research agent is drawn as `Backgrounded agent (↓ to manage · ctrl+o to expand)`, the 2.1.300 TUI string
  captured in slide 44, because the converter printed `Done (0s)` for an async launch. Markdown tables in headless
  answers render as raw `|` rows, since there was no TUI capture to copy a box table from.
- **42:** commit `3a16384` renames `ImagePreviewPane.tsx` → `PreviewPane.tsx` and `imagePreview.css` → `preview.css`.
  The player can add tree rows but not remove them, so the two old names stay in the sidebar from slide 42 on.
- **Separate copies:** each capture group ran in its own copy (slide 44 opens with a caption saying so). Slides 30–37 and 44 ran on a clean repo, and 38–43 and 45
  on one chained pipeline copy. So slide 44 (after 43 in deck order) shows the pre-PDF `npm test` (26 checks), and
  its file writes put `entryOrder.ts` / `sources.md` back to their pristine content. That is the slide-44 capture's
  own state.
- **Render-dir names:** BMAD renders workflows into `_bmad/render/<skill>/<folder>-<path-hash>/…`. Captures in scratch
  copies (`pipeline-dc57a7e2696f/…`) are rewritten to the real `file-browser-9a1b64436b00`, in the same category as the
  scratch-path rewrite. The level below it is left as captured.
- **“Headless Chromium has no PDF viewer”:** this belief runs through the captured planning and build files. It is
  false: the headless Chromium shots on slides 42/43 show the viewer. Wherever it appears on screen (the 3.1 build
  summary, and the 3.2 blocked turn and result file), a caption says so. No caption repeats it as fact.
- **43 fixture provenance:** of the 4 demo PDFs, 2 come from a small script (`mkpdf.py`), 1 from macOS `cupsfilter`
  and 1 from Chromium print-to-PDF. build-auto itself reports “three producers” as met by label only.
- **Private address:** Claude's own `git show` output on slides 39/40 contains `Author: Netanel <…>`. By the user's
  decision (2026-10-16), the address is rewritten to `noreply@ravtech.example` and the name stays. The generators' leak
  check rejects any build that would still contain the real address.
- **Fresh sessions:** the 34, 37 and 44 captures each started a fresh session. The demo shows each one as `/clear` + banner, never as a replayed trust/imports dialog, because the presenter's folder has been trusted since Levels 1–3.

## Viewer note: YAML/TOML

The `.yaml` / `.toml` files (`config.toml`, `manifest.yaml`, `config.user.toml`, `sprint-status.yaml`) are opened in the
file viewer. This needs the **fixed IDE template** in `~/repos/agentnet-marketplace/live-demo-animation/assets/ide-template.html`
(applied 2026-10-15), which highlights key and value separately. An older template corrupts every `key: value` line.

The switch is not in `timeline.json`; it lives in the generators: `VIEWER_YAML_OK` in `.scratch-demo/timeline/common.py`.
- `True` (current) emits the viewer beats.
- `False` swaps each one for its real terminal capture (`grep`/`cat`/`head`).

Flip it only if the demo must be built with an unfixed template, then regenerate.

## CLAUDE.md after the freeze was lifted

The `_bmad-output/**` freeze was lifted on 2026-10-15. Slide 30 therefore opens the **current** `CLAUDE.md`,
where §1 says `_bmad-output/**` is written by the BMAD workflows. The slide-30 capture snapshot still has the
older "never edit `_bmad-output/**`" wording. Every other file the demo opens is byte-identical to its
capture snapshot.

## Rebuilding

`timeline.json` is self-contained:
- Every file body the viewer shows is inline: a `file.open` carries its `content` unless an earlier `file.write`
  supplies it.
- Images are the JPEGs here, by basename.

`--project-root` supplies only the **sidebar tree** (file names). The builds checked on 2026-10-16:

| Root | Result |
| --- | --- |
| `projects/file-browser` | Identical to the pristine scratch copy: problems, warnings, embedded files, beats and durations. |
| An empty directory | Identical embedded files, events, beats, durations and warnings. Its only problems are 5 "not in the sidebar tree" for files opened but never written, because an empty root has no tree. |

So reverting the `_bmad-output` unfreeze in the real project cannot shift any highlight: slide 30's `CLAUDE.md` is
embedded as captured.

Rebuild from this folder alone (needs the fixed template, see above):

```bash
SKILL=~/repos/agentnet-marketplace/live-demo-animation
python3 - <<'PY'   # resolve image basenames to absolute paths for the build script
import json,os; p='course/syllabus/assets/live-demo-l4/timeline.json'; t=json.load(open(p))
t['images']={k:os.path.abspath('course/syllabus/assets/live-demo-l4/'+v) for k,v in t['images'].items()}
json.dump(t,open('/tmp/l4-timeline.json','w'),ensure_ascii=False)
PY
python3 $SKILL/scripts/build_demo.py --timeline /tmp/l4-timeline.json \
  --project-root projects/file-browser --out course/syllabus/RavTech-L4-Live-Demo.html
```

Expect `problems: []` and 25 warnings: 21 sped-up typings of long shell commands, plus 4 chapters over 75 s (39, 40, 43, 44) under the length policy.

To change the demo itself, edit the generators in `.scratch-demo/timeline/`: `gen_timeline.py` + `gen_readonly.py`,
`gen_vibe.py`, `gen_intent.py`, `gen_pipeline.py`, `gen_loop.py`, and `common.py`. They read the raw captures in `.scratch-demo/runs/`.
Then run `bash .scratch-demo/timeline/build.sh`. That folder is git-excluded scratch, so `timeline.json` is the durable source.
