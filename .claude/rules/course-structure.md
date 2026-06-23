# Per-Session Folder Structure

The course is organized so **each session is self-contained**: its folder holds everything that session needs — the slide deck, any companion HTML pages, the build spec, the legacy `.pptx`, and an `assets/` subfolder for images. Nothing a session references lives outside its own folder. The only shared, cross-session pages live in `course/syllabus/`.

## Layout

```
course/
  session-N/
    RavTech-SessionN-<Topic>.html      # the slide deck — the deliverable
    <Companion>.html                   # interactive break-out pages shown live
                                        #   (e.g. session-1/RavTech-ContextMap.html)
    sessionN-spec.md                   # the build blueprint for this deck
    RavTech-SessionN-<Topic>.pptx      # legacy PowerPoint source (kept for reference)
    assets/                            # everything the HTML references
      <category>/...                   #   e.g. context-screenshots/context-shot-1.png
  syllabus/                            # course-wide pages reused across sessions
                                       #   (syllabi, RavTech-8-Levels-Overview.html)
```

`course/session-1/` is the built reference — mirror it when scaffolding a new session.

## Rules for new session slides

1. Build every new session's files **inside `course/session-N/`** — never at the repo root, never inside another session's folder.
2. Keep all paths **relative and folder-local**: reference images as `assets/<…>` and link companion pages by bare filename (`href="RavTech-Foo.html"`), so the folder stays portable and self-contained. No `../` references into sibling sessions or the repo root.
3. Put every image/screenshot a deck uses under **that session's** `assets/`. Don't reach into another session's `assets/`.
4. Pages reused across sessions (syllabi, the 8-Levels overview) belong in `course/syllabus/`, not inside a session folder.
5. After moving or adding files, verify the deck still resolves: every `src=`/`href=` to a local file must point at a file that exists in the same folder tree.
