---
name: generate-fixture
description: Generate a synthetic folder tree on disk (nested folders, dot-files, numeric names, empty dirs, two small PNG/JPEG files) for manually exercising the picker. Rarely needed — kept manual so its description never sits in context.
disable-model-invocation: true
allowed-tools: Bash(mkdir *), Bash(python3 *), Bash(ls *)
---

<!--
  Levels 1–3 "Skills" / "What to add & cut" — the `disable-model-invocation` lever.
  This description is NOT in /context and Claude will never pick this skill on
  its own; typing /generate-fixture still runs it. Cost while idle: zero tokens.
-->

# Generate a QA fixture folder

Create `/tmp/fb-fixture/` (delete it first if it exists) containing:

- `Apple/`, `zebra/`, `img10/`, `img9/`, `.hidden/` (must be excluded by the walk)
- files `README`, `readme`, `notes.txt` (12 bytes), `résumé.md`, `.DS_Store`
- `img9/tiny.png` and `img10/photo.jpg` — write valid 1×1 images with a short
  Python snippet (`zlib` for the PNG; a minimal JFIF header for the JPEG)
- an **empty** folder `empty/` (the declared `webkitdirectory` blind spot)

Then print `ls -laR /tmp/fb-fixture` and remind the presenter: pick this folder
in the running app (`npm run dev`) and confirm folders sort before files,
`img9` before `img10`, `Apple` before `zebra`, and `.hidden` is absent.
