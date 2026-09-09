import sys,os,re,html
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from topicgen import sessions, load, txt
OUT='/Users/netanele/repos/AI-Courses/course/syllabus/special-purpose/agentic-developement/RavTech-Agentic-Engineering-Syllabus-10-Modules-EN-print.html'

# ---- levels, pulled from source -------------------------------------------
body=load()
lv=re.search(r'<section[^>]*id="levels"[^>]*>(.*?)</section>',body,re.S).group(1)
LEVELS=[]
for c in re.findall(r'<div class="level-card"[^>]*>(.*?)</div>\s*</div>',lv,re.S):
    g=lambda p:(re.search(p,c,re.S).group(1) if re.search(p,c,re.S) else '')
    LEVELS.append((txt(g(r'level-num">(.*?)</div>')),txt(g(r'level-title">(.*?)</div>')),
                   txt(g(r'level-desc">(.*?)</p>')),txt(g(r'level-tier[^"]*">(.*?)</span>')),txt(g(r'level-sess">(.*?)</span>'))))
LEVEL_SHORT={  # one clean line each, trimmed from the source description
 'Level 1–2':'Completion, in-editor chat, multi-file edits, Plan Mode. Where teams stall.',
 'Level 3':'“Every token fights for its place.” <code>CLAUDE.md</code>, rules, memory.',
 'Level 4':'PLAN → DELEGATE → ASSESS → CODIFY; every lesson becomes a rule.',
 'Level 5':'From thinking to acting: connect systems; package expertise as skills.',
 'Level 6':'Backpressure — tests, types, linters and hooks as constraints.',
 'Level 7':'Work while you don’t watch: <code>/goal</code>, <code>/loop</code>, headless runs, CI, workflows.',
 'Level 8':'Peer-to-peer coordination, no dispatcher: a lead plus specialist teammates.',
 'Cross-cutting':'The spec is the artifact, the code the build output. EARS, Spec Kit, BMAD.'}
MODULE_HOURS=16
TIER_CLASS={'Foundation':'t-f','Core Practice':'t-c','Advanced':'t-a','Frontier':'t-x','Cross-cutting':'t-s'}

TOOLKIT=[('Graphify','A knowledge graph of your codebase as persistent memory — navigate structure, not grep.','2'),
 ('GitHub Spec Kit','The document-first path: Specify → Plan → Tasks → Implement, native to Claude Code.','3'),
 ('BMAD-METHOD','Specialist agent personas running a four-phase pipeline from brief to shipped story.','3'),
 ('code-review-graph','Graph-driven review: works out a change’s blast radius and focuses on what it touches.','5'),
 ('awesome-claude-code','A curated index of plugins, skills, hooks and MCP servers to assemble a stack from.','5'),
 ('Workflow libraries','Workflow scripts for the common shapes: multi-dimensional review, refactoring, upgrades.','9')]
FIT=['A working developer with a real codebase to bring',
 'Already using an AI assistant daily, and getting a fraction of it',
 'A tech lead or architect who must decide how the team adopts this',
 'Responsible for a legacy system where review discipline matters most',
 'A platform or DevOps engineer wanting agents inside CI, with guardrails',
 'Sceptical, and want failure modes taught as seriously as capabilities']
NOTFIT=['You want an introduction to programming; fluency in a real stack is assumed',
 'You want a tool demo rather than a change in working practice',
 'You cannot bring a real project; every lab runs against your own code',
 'You are after prompt tips only — that is one part of one module',
 'You need a non-technical, strategy-level overview for management']
DELIV=[('01','A production feature, shipped through the full pipeline',
  'A real backlog item taken end to end: specified in EARS with Spec Kit or a BMAD pipeline; grounded in a context layer of rules and memory; connected through MCP; bounded by a harness of tests, types and hooks; executed by a background agent, loop, workflow or team; reviewed automatically, then signed off and merged.'),
 ('02','A Team Agentic Playbook',
  'A short document that lets your team adopt this without repeating the course. <b>Stack</b>: the MCP servers, skills, hooks and plugins you standardised on. <b>Standards</b>: context conventions and spec templates. <b>Workflows</b>: your pipeline, step by step. <b>Governance</b>: responsibility contract, review, escalation. <b>Metrics</b>: baselines. <b>Roadmap</b>: pilot, rollout, scale.')]
MODULE_BUILD=[('Theory','The concepts, the commands and the failure modes.'),
 ('Live demo','The instructor applies all of it to a real production-shaped codebase — no slideware, no toy examples.'),
 ('Hands-on lab','Participants do the same on a project of their own.'),
 ('Homework','Built on that module’s material — optional but strongly recommended: the levels compound.')]

def esc(s): return s
def li(items): return ''.join('<li>%s</li>'%esc(i) for i in items)

S=sessions()
rows=[]
for s_ in S:
    n=int(s_['num']); tier=s_['tag'].split(' · ')[0]
    rows.append(f'''<tr>
<td class="cnum">{n}</td>
<td class="cses"><span class="ctag {TIER_CLASS.get(tier,'t-c')}">{s_['tag']}</span><span class="ctit">{s_['title']}</span><span class="chrs">{MODULE_HOURS} h</span></td>
<td class="ctop">{''.join('<span class="tp">%s</span>'%t for t in s_['topics'])}</td>
</tr>''')

levels_rows=''.join(
 f'<tr><td class="lnum">{n}</td><td class="ltit">{t}</td><td class="ldesc">{LEVEL_SHORT.get(n,d)}</td>'
 f'<td class="ltier"><span class="{TIER_CLASS.get(tier,"t-c")}">{tier}</span></td><td class="lsess">{ses}</td></tr>'
 for n,t,d,tier,ses in ((a,b,c,d_,re.sub(r'^Sessions?',lambda m:'Modules' if m.group(0)=='Sessions' else 'Module',e)) for a,b,c,d_,e in LEVELS))

HTML=f'''<meta charset="utf-8">
<title>RavTech — Agentic Engineering with Claude Code · Syllabus</title>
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
.mast{{background:var(--navy);color:#fff;padding:6px 11px 7px;border-radius:5px;margin-bottom:6px}}
.mast .brand{{font-size:6.6pt;letter-spacing:.16em;text-transform:uppercase;color:var(--cyan);font-weight:600}}
.mast h1{{font-size:17.5pt;font-weight:800;letter-spacing:-.4px;line-height:1.05;margin:3px 0 2px}}
.mast h1 em{{font-style:normal;color:var(--cyan)}}
.mast .sub{{font-size:8.6pt;color:#c3d3e6;font-weight:500}}
.facts{{display:flex;gap:0;margin-top:6px;border-top:1px solid rgba(255,255,255,.18);padding-top:5px}}
.facts div{{flex:1;border-left:1px solid rgba(255,255,255,.14);padding-left:7px}}
.facts div:first-child{{border-left:0;padding-left:0}}
.facts .k{{font-size:6.1pt;letter-spacing:.11em;text-transform:uppercase;color:#8fb8d6}}
.facts .v{{font-size:8.1pt;font-weight:700;color:#fff}}

/* section chrome */
.sec{{margin-top:5px}}
.sec>h2{{font-size:10.2pt;font-weight:700;color:var(--navy);letter-spacing:-.2px;padding-bottom:2px;border-bottom:1.5px solid var(--cyan);margin-bottom:3.5px}}
.sec>h2 span{{float:right;font-size:6.7pt;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--mut2);padding-top:3px}}
.lead{{color:var(--mut);font-size:8.1pt}}
.two{{display:grid;grid-template-columns:1fr 1fr;gap:8px}}
.three{{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}}
.four{{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}}
p{{margin:0 0 3px}}

/* tier chips */
.t-f,.t-c,.t-a,.t-x,.t-s{{font-size:6.2pt;font-weight:700;letter-spacing:.07em;text-transform:uppercase;padding:1px 5px;border-radius:9px;white-space:nowrap}}
.t-f{{background:#e3f7ff;color:#0b6f92}} .t-c{{background:#e2ecfb;color:#1e4d8b}}
.t-a{{background:#fdecdd;color:#a3510a}} .t-x{{background:#f0e4fb;color:#6b2fa0}} .t-s{{background:#e7f5ec;color:#1c6b3f}}

/* levels table */
table.lv{{width:100%;border-collapse:collapse;font-size:7.5pt}}
table.lv td{{border-bottom:1px solid var(--line);padding:2px 5px;vertical-align:top}}
table.lv tr:last-child td{{border-bottom:0}}
.lnum{{white-space:nowrap;font-weight:700;color:var(--cyan);width:42px;font-size:7.1pt}}
.ltit{{font-weight:700;color:var(--navy);width:150px}}
.ldesc{{color:var(--mut)}}
.ltier{{width:62px}} .lsess{{width:48px;color:var(--mut2);font-weight:600;text-align:right;white-space:nowrap}}

/* generic mini cards */
.mini{{border:1px solid var(--line);border-radius:4px;padding:4px 6px;background:var(--tint)}}
.mini h4{{font-size:7.7pt;color:var(--navy);margin-bottom:1px}}
.mini p{{color:var(--mut);margin:0}}
ul.tick{{margin:0;padding-left:11px}} ul.tick li{{margin-bottom:0.5px;color:var(--mut)}}
ul.tick li::marker{{color:var(--cyan)}}
ul.no li::marker{{color:var(--mut2)}}

/* toolkit */
table.tk{{width:100%;border-collapse:collapse;font-size:7.4pt}}
table.tk td{{border-bottom:1px solid var(--line);padding:1.9px 5px;vertical-align:top}}
table.tk tr:last-child td{{border-bottom:0}}
.tkn{{font-weight:700;color:var(--navy);width:120px;font-family:'JetBrains Mono',monospace;font-size:6.9pt}}
.tks{{width:50px;text-align:right;color:var(--mut2);font-weight:600;white-space:nowrap}}

/* deliverables */
.dl{{border:1px solid var(--line);border-left:2.5px solid var(--accent);border-radius:4px;padding:4px 6px;background:#fff}}
.dl .no{{font-family:'JetBrains Mono',monospace;font-size:6.6pt;color:var(--accent);font-weight:600}}
.dl h4{{font-size:8pt;color:var(--navy);margin:0 0 2px}}
.dl p{{color:var(--mut);margin:0}}

/* curriculum table */
table.cur{{width:100%;border-collapse:collapse;font-size:7.6pt;table-layout:fixed;line-height:1.32}}
table.cur th{{font-family:'Rubik',sans-serif;font-size:6.3pt;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--mut2);text-align:left;padding:0 6px 3px;border-bottom:1.5px solid var(--cyan)}}
table.cur td{{border-bottom:1px solid var(--line);padding:5px 7px;vertical-align:top}}
table.cur tbody tr:nth-child(even){{background:var(--tint)}}
table.cur tr:last-child td{{border-bottom:0}}
.cnum{{width:18px;font-family:'Rubik',sans-serif;font-weight:700;font-size:9pt;color:var(--cyan);text-align:center;line-height:1.1}}
.cses{{width:158px;overflow:hidden}}
.ctag{{display:inline-block;margin-bottom:2px;white-space:normal;line-height:1.5;overflow-wrap:anywhere}}
.ctit{{display:block;font-family:'Rubik',sans-serif;font-weight:700;font-size:8.4pt;color:var(--navy);letter-spacing:-.2px;line-height:1.16}}
.chrs{{display:inline-block;margin-top:2px;font-size:6.4pt;font-weight:700;color:var(--blue);background:var(--tint2);border:1px solid #cfe0f2;border-radius:9px;padding:.5px 5px;line-height:1.5}}
.ctop{{color:var(--mut)}}
.tp:not(:last-child)::after{{content:' · ';color:var(--cyan);font-weight:700}}

.foot{{margin-top:4px;padding-top:2.5px;border-top:1px solid var(--line);display:flex;justify-content:space-between;font-size:6.5pt;color:var(--mut2)}}
</style>

<!-- ============================ PAGE 1 ============================ -->
<div class="page">
 <div class="mast">
  <div class="brand">RavTech · Professional Training Program · 2026</div>
  <h1>Agentic Engineering with <em>Claude Code</em></h1>
  <div class="sub">Course syllabus — a hands-on programme for working developers</div>
  <div class="facts">
   <div><div class="k">Structure</div><div class="v">10 modules × {MODULE_HOURS} h</div></div>
   <div><div class="k">Framework</div><div class="v">8 capability levels</div></div>
   <div><div class="k">Each module</div><div class="v">Theory · Demo · Lab</div></div>
   <div><div class="k">Audience</div><div class="v">Developers, 2+ yrs</div></div>
   <div><div class="k">Delivery</div><div class="v">English or Hebrew</div></div>
   <div><div class="k">Total</div><div class="v">{10*MODULE_HOURS} hours</div></div>
  </div>
 </div>

 <div class="sec">
  <h2>Introduction<span>What the course is</span></h2>
  <div class="two">
   <div>
    <p><b>Agentic engineering is the practice of building software alongside AI agents that can plan, decide, act and correct themselves</b> — and, more importantly, of building the scaffolding that makes that safe and repeatable: the context they read, the specs they follow, the tools they reach, the constraints they satisfy, and how several coordinate.</p>
    <p>The gap between teams isn’t which model they use — it’s how much of the engineering loop they’ve handed over. Most developers still type prompts one at a time; a few have agents that plan, run the test suite, open the pull request, and stop only when a condition they wrote is provably met. <b>That gap is a set of learnable skills, and it is what this course teaches.</b></p>
   </div>
   <div>
    <p>The <b>8-level maturity model</b> is the map. Teams start with a passive completion assistant and climb, level by level, to agent teams that deliver whole features overnight. Ten modules, each covering a single level (or half of one), so the material stays deep rather than broad — every module ends with something working in your repo.</p>
    <p>The course runs on <b>one continuous example</b>: a single real codebase grows through all ten modules — gaining a context layer, then specs, MCP connections, skills and plugins, hooks and permissions, background agents and workflows — so participants see the whole system assembled, not ten disconnected features.</p>
   </div>
  </div>
  <div class="mini" style="margin-top:4px"><p><b style="color:var(--navy)">How each module is built —</b> a <b>theory</b> block covering the concepts, the commands and the failure modes; a <b>live demo</b> in which the instructor applies all of it to a real production-shaped codebase (no slideware, no toy examples); a <b>hands-on lab</b> where participants do the same on a project of their own; and <b>homework</b> on that module’s material — optional but strongly recommended, since the levels compound.</p></div>
 </div>

 <div class="sec">
  <h2>The eight levels of agentic maturity<span>The map</span></h2>
  <p class="lead" style="margin-bottom:4px">Four tiers — Foundation, Core Practice, Advanced and Frontier. The course moves through all of them; the pivotal transition is from <i>“AI that assists”</i> to <i>“AI that delivers”</i>.</p>
  <table class="lv">{levels_rows}</table>
 </div>

 <div class="sec">
  <h2>What you leave with<span>Deliverables</span></h2>
  <div class="two">
   {''.join('<div class="dl"><div class="no">Deliverable %s</div><h4>%s</h4><p>%s</p></div>'%d for d in DELIV)}
  </div>
 </div>

 <div class="sec">
  <h2>Who this course is for<span>Fit</span></h2>
  <div class="two">
   <div><p class="lead" style="margin-bottom:2px"><b style="color:var(--navy)">A strong fit if you’re…</b></p><ul class="tick">{li(FIT)}</ul></div>
   <div><p class="lead" style="margin-bottom:2px"><b style="color:var(--navy)">Probably not for you if…</b></p><ul class="tick no">{li(NOTFIT)}</ul></div>
  </div>
 </div>


 <div class="sec">
  <h2>Tools and frameworks you’ll actually use<span>The ecosystem</span></h2>
  <table class="tk">{''.join('<tr><td class="tkn">%s</td><td>%s</td><td class="tks">Module %s</td></tr>'%t for t in TOOLKIT)}</table>
 </div>
 <div class="foot"><span>RavTech · Agentic Engineering with Claude Code</span><span>Page 1 of 2 · Overview, levels &amp; toolkit</span></div>
</div>

<!-- ============================ PAGE 2 ============================ -->
<div class="page">
 <div class="sec" style="margin-top:0">
  <h2>The full curriculum<span>Ten modules · {MODULE_HOURS} h each · {10*MODULE_HOURS} h total</span></h2>
  <table class="cur">
   <thead><tr><th class="cnum">#</th><th class="cses">Module</th><th>Topics covered</th></tr></thead>
   <tbody>{''.join(rows)}</tbody>
  </table>
 </div>
 <div class="foot"><span>RavTech · Agentic Engineering with Claude Code</span><span>Page 2 of 2 · The full curriculum</span></div>
</div>
'''
open(OUT,'w').write(HTML)
print('wrote',OUT,len(HTML),'bytes')
