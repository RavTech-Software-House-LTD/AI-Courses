# live-demo — browser-pane image sources

Captured 2026-10-09 with the project-local Playwright CLI (`npx playwright-cli`, Chromium, 1x device scale) and converted to JPEG q80 with `sips`. All files are under 300 KB.

| File | Dimensions | Bytes | Source / command |
| --- | --- | --- | --- |
| `graph-ui.jpg` | 1400×833 | 181007 | Extracted verbatim from the base64 `<img … data-zoom … alt="codebase-memory-mcp graph UI showing the file-browser repo: 887 nodes, 1,469 edges">` on line 2445 of `course/syllabus/RavTech-All-Sessions-Combined.html` (`sed -n 2445p … \| grep -o 'data:image/jpeg;base64,[A-Za-z0-9+/=]*' \| base64 -d`). Baseline JFIF JPEG, untouched. |
| `graph-ui-live.jpg` | 1400×833 | 295521 | Live codebase-memory-mcp UI at `http://localhost:9749` → Projects → `Users-netanele-repos-AI-Courses-projects-file-browser` → **View Graph** (URL `/?tab=graph&project=Users-netanele-repos-AI-Courses-projects-file-browser`), viewport 1400×833, ~10 s render wait, zoomed out with 7 mouse-wheel steps so the whole 887-node / 1,469-edge graph fits. All node types on. |
| `graph-ui-deadcode.jpg` | 1400×833 | 275238 | Same graph with **Dead code → Color by status** on (legend: Dead = red, One caller = orange, Entry/route = blue, Test = purple, Normal = green; panel shows "1 dead"). All node types on, zoomed out the same way. See deviation note below. |
| `context-map.jpg` | 1280×800 | 112008 | `http://localhost:8766/RavTech-ContextMap.html` (served with `python3 -m http.server 8766 --directory course/syllabus`), viewport 1280×800, page as loaded (hero + top of section 1). |
| `context-map-window.jpg` | 1280×800 | 116759 | Same page scrolled to section 1 "What's actually in your window right now" (`window.scrollTo(0,640)`): the `/context` budget bar and category cards. Extra capture, not in the original list. |
| `context-map-claude-md.jpg` | 1280×800 | 126593 | Same page, section 2 "Where every byte lives on disk", after clicking the project-side `CLAUDE.md` row (`./.claude/` card). Scrolled so the two file cards and the inspector panel are both in view. Panel reads: `CLAUDE.md · SESSION START · category: Memory files · typical cost: ~0.3k · "The project constitution at the repo root. Loaded every session; concatenated after your global CLAUDE.md (closer to the work = read last)."` |

## Deviations from the brief

- **Dead-code capture.** The requested recipe (untick node types to leave Function + File, then "Show only dead code") produced an empty canvas: with Function + File the UI reports "All nodes filtered out"; with all node types the filter reports `1 nodes / 0 edges · filtered from 887` but the lone node is never drawn (also empty after Refresh, reload, and zoom in/out). The single dead node is therefore not a Function or File. `graph-ui-deadcode.jpg` uses **Color by status** instead, which keeps the full graph visible and colours every node by caller status, with the "1 dead" counter and the status legend in the left panel.
- **Function + File only** view (Color by status, 233 nodes / 0 edges) was captured but not kept: with only those two types selected the UI draws no edges, so it reads as scattered dots.
- The ContextMap page still labels the model readout `claude-sonnet-4-6` / `Sonnet · 200K` / `Opus · 1M` (page content, not changed here).

## Reproduce

```bash
cd /Users/netanele/repos/AI-Courses
npx playwright-cli -s=graph open http://localhost:9749 && npx playwright-cli -s=graph resize 1400 833
npx playwright-cli -s=graph snapshot            # find the file-browser "View Graph" ref, click it
npx playwright-cli -s=graph mousemove 830 440 && npx playwright-cli -s=graph mousewheel 0 400   # ×7
npx playwright-cli -s=graph screenshot --filename=graph-ui-live.png
# click "Color by status" ref, then screenshot graph-ui-deadcode.png

python3 -m http.server 8766 --directory course/syllabus &
npx playwright-cli -s=ctx open http://localhost:8766/RavTech-ContextMap.html && npx playwright-cli -s=ctx resize 1280 800
npx playwright-cli -s=ctx screenshot --filename=context-map.png
npx playwright-cli -s=ctx snapshot              # click the ./.claude/ CLAUDE.md row ref, scroll ~300px, screenshot

sips -s format jpeg -s formatOptions 80 in.png --out out.jpg
```

## Rebuilding the demo

`timeline.json` here is the self-contained build input for `../RavTech-L1-3-Live-Demo.html` (every captured
file body is inlined; `images` are the JPEGs in this folder, by basename). Rebuild with the
`live-demo-animation` skill (source: `~/repos/agentnet-marketplace/live-demo-animation`):

```bash
SKILL=~/repos/agentnet-marketplace/live-demo-animation
python3 - <<'PY'   # resolve image basenames to absolute paths for the build script
import json,os; p='course/syllabus/assets/live-demo/timeline.json'; t=json.load(open(p))
t['images']={k:os.path.abspath('course/syllabus/assets/live-demo/'+v) for k,v in t['images'].items()}
json.dump(t,open('/tmp/l13-timeline.json','w'),ensure_ascii=False)
PY
python3 $SKILL/scripts/build_demo.py --timeline /tmp/l13-timeline.json \
  --project-root projects/file-browser --out course/syllabus/RavTech-L1-3-Live-Demo.html
```

Chapter ids (`chapter.id`) must match the `data-demo` attribute on the corresponding `<section>` in
`RavTech-All-Sessions-Combined.html` — the deck's `D` key opens `RavTech-L1-3-Live-Demo.html?chapter=<id>`.
