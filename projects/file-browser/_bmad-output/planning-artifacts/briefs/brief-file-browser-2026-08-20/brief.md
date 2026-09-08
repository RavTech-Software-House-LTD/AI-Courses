---
title: Product Brief - File Browser
status: draft
created: 2026-08-20
updated: 2026-08-20
---

# Product Brief: File Browser

## Executive Summary

File Browser is a web app that lets a user pick a folder on their own machine, see its contents as a file/folder tree in a sidebar, and click any file to view its details in a pane alongside the tree. It is a course-assignment proof of concept: the goal is to demonstrate, end to end, that a browser can read a local directory structure and surface meaningful per-file information without any server or upload step. [ASSUMPTION: the deliverable is a working demo plus whatever writeup the course requires, not a production tool — confirm against the actual assignment brief/rubric.]

## The Problem

[ASSUMPTION: framed as an assignment prompt rather than a real-world pain point.] The assignment asks the student to show that a browser-based app can act like a lightweight file explorer: let a user open a folder, browse its structure, and inspect a file's details — all client-side. The open question driving the brainstorm was feasibility: how much file detail can actually be pulled from the browser sandbox, and by what mechanism. That question is now answered (see below); the remaining work is building the app that proves it.

## The Solution

A single-page web app with three parts:
- **Folder picker** — user selects a local folder via the File System Access API (or an `<input webkitdirectory>` fallback for broader browser support).
- **Sidebar tree** — renders the folder's contents as an expandable file/folder tree.
- **Detail pane** — when a file is selected, shows its available metadata (name, size, type, last-modified) and, where feasible, deeper per-type detail.

This directly follows the brainstorm's feasibility finding: File objects from either API expose name/size/type/lastModified for free with no file-content reads. Anything beyond that (EXIF data, PDF page counts, hashes) requires reading the file's bytes client-side and parsing per file type — extra work, done only for the types the demo needs to look impressive. OS-level metadata (owner, creation date) is not available in the browser at all and is out of scope by platform limitation, not choice.

## Who This Serves

Primary "user" is the person grading the assignment, watching a live or recorded demo. Secondary user is the student building it, who needs a scope tight enough to finish on time and a result solid enough to demo confidently. [ASSUMPTION: no end users beyond this — not being built for public/real-world use.]

## Scope

**In for v1:**
- Folder selection (File System Access API, with `webkitdirectory` fallback)
- Sidebar tree view of folders/files, expand/collapse
- Click-to-select a file, detail pane showing name/size/type/last-modified
- At least one "deeper" detail type as a feasibility showcase (e.g., image dimensions/EXIF, or PDF page count) [ASSUMPTION: pick one type to go deep on rather than spreading thin — recommend deciding this early since it's the main technical risk]

**Out for v1:**
- File editing, uploading, or writing back to disk
- Any server/backend component or persistence
- OS-level metadata (owner, permissions, creation date) — confirmed unavailable to browsers
- Search, multi-file selection, drag-and-drop, or other file-manager conveniences beyond browse-and-inspect

## Success Criteria

- App runs in-browser, no backend, and a user can go from "pick a folder" to "see a file's details" without errors.
- Demonstrates the feasibility finding live: shows both the free metadata (name/size/type/lastModified) and at least one type of deeper, parsed detail.
- [ASSUMPTION: meets whatever the course rubric scores — confirm rubric criteria and fold them in here directly once available, since that rubric is the real success definition.]

## Open Questions

- What does the actual assignment rubric require (specific features, writeup, presentation format, deadline)?
- Which file type should the "deeper detail" showcase target — images (EXIF/dimensions), PDFs (page count), or something else?
- Any constraint on browser support (e.g., must work in Safari, which lacks full File System Access API support and would need the `webkitdirectory` fallback path)?
