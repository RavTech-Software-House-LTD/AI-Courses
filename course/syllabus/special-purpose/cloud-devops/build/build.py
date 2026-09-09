# -*- coding: utf-8 -*-
"""Compose the 2-page print syllabus for Cloud & DevOps Engineering.

Content lives in content.py. CSS and page skeleton are forked from
course/syllabus/build-syllabus-print/build.py so the two syllabi read as a pair.
"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from content import (MODULE_HOURS, COURSE, TAGLINE, SUBTITLE, PHASES, MODULES,
                     INTRO, MODULE_BUILD, TOOLKIT, FIT, NOTFIT, DELIV, COST_NOTE)

OUT = os.path.join(HERE, '..', 'RavTech-Cloud-DevOps-Engineering-Syllabus-10-Modules-EN-print.html')
N = len(MODULES)
TOTAL = N * MODULE_HOURS

li = lambda items: ''.join('<li>%s</li>' % i for i in items)

rows = ''.join(f'''<tr>
<td class="cnum">{m['num']}</td>
<td class="cses"><span class="ctag {m['pc']}">{m['phase']}</span><span class="ctit">{m['title']}</span><span class="chrs">{MODULE_HOURS} h</span></td>
<td class="ctop">{''.join('<span class="tp">%s</span>' % t for t in m['topics'])}<div class="cai"><span class="aik">AI</span>{m['ai']}</div></td>
</tr>''' for m in MODULES)

phase_rows = ''.join(
 f'<tr><td class="lnum"><span class="{c}">{p}</span></td>'
 f'<td class="ldesc">{d}</td><td class="lsess">{mods}</td></tr>'
 for p, c, mods, d in PHASES)

HTML = f'''<meta charset="utf-8">
<title>RavTech — Cloud &amp; DevOps Engineering · Syllabus</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800&family=Rubik:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
:root{{--navy:#0a1f3d;--deep:#0e2138;--blue:#1e4d8b;--cyan:#00c8ff;--accent:#ff7a00;--ink:#16283f;--mut:#51637c;--mut2:#7c8aa3;--line:#d6e0ec;--tint:#f4f8fc;--tint2:#eaf1f9}}
@page{{size:Letter;margin:11mm 10mm 9mm}}
*{{box-sizing:border-box}}
body{{margin:0;font-family:'Heebo',system-ui,sans-serif;font-size:7.8pt;line-height:1.26;color:var(--ink);background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
code{{font-family:'JetBrains Mono',monospace;font-size:.92em;background:var(--tint2);color:var(--blue);padding:0 .22em;border-radius:2px}}
.page{{break-after:page}} .page:last-child{{break-after:auto}}
h1,h2,h3,h4{{margin:0;font-family:'Rubik',sans-serif}}

/* masthead */
.mast{{background:var(--navy);color:#fff;padding:5px 11px 6px;border-radius:5px;margin-bottom:6px}}
.mast .brand{{font-size:6.6pt;letter-spacing:.16em;text-transform:uppercase;color:var(--cyan);font-weight:600}}
.mast h1{{font-size:17pt;font-weight:800;letter-spacing:-.4px;line-height:1.05;margin:3px 0 2px}}
.mast h1 em{{font-style:normal;color:var(--cyan)}}
.mast .sub{{font-size:8.6pt;color:#c3d3e6;font-weight:500}}
.facts{{display:flex;gap:0;margin-top:5px;border-top:1px solid rgba(255,255,255,.18);padding-top:4px}}
.facts div{{flex:1;border-left:1px solid rgba(255,255,255,.14);padding-left:7px}}
.facts div:first-child{{border-left:0;padding-left:0}}
.facts .k{{font-size:6.1pt;letter-spacing:.11em;text-transform:uppercase;color:#8fb8d6}}
.facts .v{{font-size:8.1pt;font-weight:700;color:#fff}}

/* section chrome */
.sec{{margin-top:4px}}
.sec>h2{{font-size:10.2pt;font-weight:700;color:var(--navy);letter-spacing:-.2px;padding-bottom:2px;border-bottom:1.5px solid var(--cyan);margin-bottom:3px}}
.sec>h2 span{{float:right;font-size:6.7pt;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--mut2);padding-top:3px}}
.lead{{color:var(--mut);font-size:8.1pt}}
.two{{display:grid;grid-template-columns:1fr 1fr;gap:8px}}
p{{margin:0 0 3px}}

/* phase chips — colours echo the lifecycle colour-coding of the course */
.p-ai,.p-code,.p-build,.p-pack,.p-deploy,.p-orch,.p-obs{{font-size:6.2pt;font-weight:700;letter-spacing:.07em;text-transform:uppercase;padding:1px 5px;border-radius:9px;white-space:nowrap}}
.p-ai{{background:#e3f7ff;color:#0b6f92}}
.p-code{{background:#eceff3;color:#4a5768}}
.p-build{{background:#f0e4fb;color:#6b2fa0}}
.p-pack{{background:#e2ecfb;color:#1e4d8b}}
.p-deploy{{background:#fdecdd;color:#a3510a}}
.p-orch{{background:#e4eafb;color:#33409c}}
.p-obs{{background:#e7f5ec;color:#1c6b3f}}

/* lifecycle table */
table.lv{{width:100%;border-collapse:collapse;font-size:7.5pt}}
table.lv td{{border-bottom:1px solid var(--line);padding:2px 5px;vertical-align:top}}
table.lv tr:last-child td{{border-bottom:0}}
.lnum{{width:132px;white-space:nowrap}}
.ldesc{{color:var(--mut)}}
.lsess{{width:78px;color:var(--mut2);font-weight:600;text-align:right;white-space:nowrap}}

/* generic mini cards */
.mini{{border:1px solid var(--line);border-radius:4px;padding:3.5px 6px;background:var(--tint)}}
.mini p{{color:var(--mut);margin:0}}
ul.tick{{margin:0;padding-left:11px}} ul.tick li{{margin-bottom:0.5px;color:var(--mut)}}
ul.tick li::marker{{color:var(--cyan)}}
ul.no li::marker{{color:var(--mut2)}}

/* toolkit */
table.tk{{width:100%;border-collapse:collapse;font-size:7.4pt}}
table.tk td{{border-bottom:1px solid var(--line);padding:1.5px 5px;vertical-align:top}}
table.tk tr:last-child td{{border-bottom:0}}
.tkn{{font-weight:700;color:var(--navy);width:120px;font-family:'JetBrains Mono',monospace;font-size:6.9pt}}
.tks{{width:56px;text-align:right;color:var(--mut2);font-weight:600;white-space:nowrap}}

/* deliverables */
.dl{{border:1px solid var(--line);border-left:2.5px solid var(--accent);border-radius:4px;padding:4px 6px;background:#fff}}
.dl .no{{font-family:'JetBrains Mono',monospace;font-size:6.6pt;color:var(--accent);font-weight:600}}
.dl h4{{font-size:8pt;color:var(--navy);margin:0 0 2px}}
.dl p{{color:var(--mut);margin:0}}

/* curriculum table */
table.cur{{width:100%;border-collapse:collapse;font-size:7.2pt;table-layout:fixed;line-height:1.29}}
table.cur th{{font-family:'Rubik',sans-serif;font-size:6.3pt;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--mut2);text-align:left;padding:0 6px 3px;border-bottom:1.5px solid var(--cyan)}}
table.cur td{{border-bottom:1px solid var(--line);padding:3.6px 6px;vertical-align:top}}
table.cur tbody tr:nth-child(even){{background:var(--tint)}}
table.cur tr:last-child td{{border-bottom:0}}
.cnum{{width:18px;font-family:'Rubik',sans-serif;font-weight:700;font-size:9pt;color:var(--cyan);text-align:center;line-height:1.1}}
.cses{{width:150px;overflow:hidden}}
.ctag{{display:inline-block;margin-bottom:2px;white-space:normal;line-height:1.5;overflow-wrap:anywhere}}
.ctit{{display:block;font-family:'Rubik',sans-serif;font-weight:700;font-size:8pt;color:var(--navy);letter-spacing:-.2px;line-height:1.16}}
.chrs{{display:inline-block;margin-top:2px;font-size:6.4pt;font-weight:700;color:var(--blue);background:var(--tint2);border:1px solid #cfe0f2;border-radius:9px;padding:.5px 5px;line-height:1.5}}
.ctop{{color:var(--mut)}}
.tp:not(:last-child)::after{{content:' · ';color:var(--cyan);font-weight:700}}
.cai{{margin-top:1.5px;color:var(--blue);font-style:italic}}
.aik{{font-style:normal;display:inline-block;font-size:6.1pt;font-weight:700;letter-spacing:.09em;color:var(--navy);background:var(--cyan);border-radius:6px;padding:.5px 4.5px;margin-right:4px;vertical-align:1px}}

.note{{margin-top:3px;font-size:7pt;color:var(--mut);background:var(--tint);border:1px solid var(--line);border-radius:4px;padding:4px 6px}}
.foot{{margin-top:3px;padding-top:2px;border-top:1px solid var(--line);display:flex;justify-content:space-between;font-size:6.5pt;color:var(--mut2)}}
</style>

<!-- ============================ PAGE 1 ============================ -->
<div class="page">
 <div class="mast">
  <div class="brand">RavTech · Professional Training Program · 2026</div>
  <h1>Cloud &amp; <em>DevOps Engineering</em></h1>
  <div class="sub">{SUBTITLE}</div>
  <div class="facts">
   <div><div class="k">Structure</div><div class="v">{N} modules × {MODULE_HOURS} h</div></div>
   <div><div class="k">Framework</div><div class="v">6 lifecycle phases</div></div>
   <div><div class="k">Each module</div><div class="v">Theory · Demo · Lab</div></div>
   <div><div class="k">Audience</div><div class="v">Beginners</div></div>
   <div><div class="k">Delivery</div><div class="v">English or Hebrew</div></div>
   <div><div class="k">Total</div><div class="v">{TOTAL} hours</div></div>
  </div>
 </div>

 <div class="sec">
  <h2>Introduction<span>What the course is</span></h2>
  <div class="two">
   <div><p>{INTRO[0]}</p><p>{INTRO[1]}</p></div>
   <div><p>{INTRO[2]}</p><p>{INTRO[3]}</p></div>
  </div>
  <div class="mini" style="margin-top:4px"><p>{MODULE_BUILD}</p></div>
 </div>

 <div class="sec">
  <h2>The path: how code reaches users<span>The map</span></h2>
  <p class="lead" style="margin-bottom:3px">The modules follow the lifecycle a real change goes through, with AI tooling taught first and then used throughout.</p>
  <table class="lv">{phase_rows}</table>
 </div>

 <div class="sec">
  <h2>What you leave with<span>Deliverables</span></h2>
  <div class="two">
   {''.join('<div class="dl"><div class="no">Deliverable %s</div><h4>%s</h4><p>%s</p></div>' % d for d in DELIV)}
  </div>
 </div>

 <div class="sec">
  <h2>Who this course is for<span>Fit</span></h2>
  <div class="two">
   <div><p class="lead" style="margin-bottom:2px"><b style="color:var(--navy)">A strong fit if…</b></p><ul class="tick">{li(FIT)}</ul></div>
   <div><p class="lead" style="margin-bottom:2px"><b style="color:var(--navy)">Probably not for you if…</b></p><ul class="tick no">{li(NOTFIT)}</ul></div>
  </div>
 </div>

 <div class="sec">
  <h2>Tools you will actually use<span>The stack</span></h2>
  <table class="tk">{''.join('<tr><td class="tkn">%s</td><td>%s</td><td class="tks">Module %s</td></tr>' % t for t in TOOLKIT)}</table>
  <div class="note">{COST_NOTE}</div>
 </div>

 <div class="foot"><span>RavTech · Cloud &amp; DevOps Engineering</span><span>Page 1 of 2 · Overview, path &amp; stack</span></div>
</div>

<!-- ============================ PAGE 2 ============================ -->
<div class="page">
 <div class="sec" style="margin-top:0">
  <h2>The full curriculum<span>{N} modules · {MODULE_HOURS} h each · {TOTAL} h total</span></h2>
  <table class="cur">
   <thead><tr><th class="cnum">#</th><th class="cses">Module</th><th>Topics covered</th></tr></thead>
   <tbody>{rows}</tbody>
  </table>
 </div>
 <div class="foot"><span>RavTech · Cloud &amp; DevOps Engineering</span><span>Page 2 of 2 · The full curriculum</span></div>
</div>
'''

open(os.path.normpath(OUT), 'w', encoding='utf-8').write(HTML)
print('wrote', os.path.normpath(OUT), len(HTML), 'bytes')
print('modules', N, '| topics', sum(len(m['topics']) for m in MODULES), '| total hours', TOTAL)
