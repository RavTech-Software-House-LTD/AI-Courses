---
description: Report the current BMAD autopilot run status from the phase4 trace file.
allowed-tools: Read, Bash(tail *), Bash(ls *)
---
<!-- Plugin commands are namespaced: installed, this runs as
     /bmad-autopilot:autopilot-status. It ships WITH the autopilot skill because
     they form one capability — that bundling is why this is a plugin, not a
     loose command (decision framework). -->

Report the status of the current (or last) BMAD autopilot run:

1. Read the tail of `BMAD-Autopilot/phase4-trace.md` (project root). If it does
   not exist, say the autopilot has not run here and stop.
2. Summarize: which epic/story is in flight, the last workflow step completed,
   the last timestamp, and any entries marked `SYNTHESIZED` or `STALE`.
3. Surface the **Status Dashboard** section inside `BMAD-Autopilot/phase4-trace.md`
   (the at-a-glance epic/story/step grid the lead maintains) — that is the live
   dashboard, not a separate HTML file.

Read-only: never modify the trace file — only the autopilot lead writes there.
