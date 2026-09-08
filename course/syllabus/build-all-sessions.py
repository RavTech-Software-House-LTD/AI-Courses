#!/usr/bin/env python3
"""Build course/syllabus/RavTech-All-Sessions-Combined.html — all five session decks
in one self-contained HTML file.

The output is a SNAPSHOT of the five decks as they are on disk right now. Re-run this
script after editing ANY course/session-N/RavTech-SessionN-*.html, or the combined file
will silently show stale slides:

    python3 course/syllabus/build-all-sessions.py

Each deck is embedded verbatim (base64/UTF-8) and mounted into its own same-origin
iframe, so slides render byte-identically to the standalone decks — no CSS/JS merging.
Stdlib only; no dependencies.
"""
import re, os, base64, mimetypes, json, sys

ROOT = '/Users/netanele/repos/AI-Courses'
# The 8 Levels of Agentic Engineering, and which levels each session covers.
# Both are taken verbatim from the canonical source — the "8 levels -> 5 live sessions"
# section of course/syllabus/RavTech-8-Levels-Overview.html:869-910 (names at :563-820).
LEVELS = [
    (1, 'Tab Complete',                       '#3D7AC0'),
    (2, 'Agent IDE',                          '#1C84C6'),
    (3, 'Context Engineering',                '#00A6DC'),
    (4, 'Compounding Engineering',            '#00C8FF'),
    (5, 'MCP & Skills',                       '#2FD0DC'),
    (6, 'Harness Engineering',                '#2E9BD8'),
    (7, 'Background Agents & Orchestration',  '#1E6FC4'),
    (8, 'Autonomous Agent Teams',             '#ff7a00'),
]

#    n  English title                  Hebrew title                  levels        tier           deck path
DECKS = [
    (1, 'Foundations',                'יסודות',                     [1, 2, 3], 'Foundation → Core',   'course/session-1/RavTech-Session1-Foundations.html'),
    (2, 'Spec-Driven & Compounding',  'מונחה-מפרט והנדסה מצטברת',   [4],       'Core Practice',       'course/session-2/RavTech-Session2-SpecDriven-Compounding.html'),
    (3, 'MCP, Skills & Plugins',      'MCP, Skills ותוספים',        [5],       'Core Practice',       'course/session-3/RavTech-Session3-MCP-Skills-Plugins.html'),
    (4, 'Harness & Governance',       'הרתמה וממשל',                [6],       'Advanced',            'course/session-4/RavTech-Session4-Harness-Governance.html'),
    (5, 'Workflows & Agent Teams',    'Workflows וצוותי סוכנים',    [7, 8],    'Advanced → Frontier', 'course/session-5/RavTech-Session5-Workflows-AgentTeams.html'),
]
OUT = os.path.join(ROOT, 'course/syllabus/RavTech-All-Sessions-Combined.html')

def inline_assets(html, deck_dir):
    """Replace relative src="assets/..." with data: URIs so the file is self-contained."""
    def repl(m):
        quote, path = m.group(1), m.group(2)
        if path.startswith(('http:', 'https:', 'data:', '#')) or not path:
            return m.group(0)
        full = os.path.join(deck_dir, path)
        if not os.path.isfile(full):
            print(f'  !! missing asset: {path}', file=sys.stderr)
            return m.group(0)
        mime = mimetypes.guess_type(full)[0] or 'application/octet-stream'
        b64 = base64.b64encode(open(full, 'rb').read()).decode('ascii')
        print(f'  inlined {path} ({os.path.getsize(full)//1024} KB)')
        return f'src={quote}data:{mime};base64,{b64}{quote}'
    return re.sub(r'src=(["\'])([^"\']*)\1', repl, html)

decks_data = []
total = 0
for num, title_en, title_he, lv, tier, rel in DECKS:
    full = os.path.join(ROOT, rel)
    html = open(full, encoding='utf-8').read()
    print(f'Session {num}: {os.path.getsize(full)//1024} KB')
    html = inline_assets(html, os.path.dirname(full))
    n = len(re.findall(r'<section class="slide', html))
    total += n
    print(f'  slides: {n}')
    b64 = base64.b64encode(html.encode('utf-8')).decode('ascii')
    decks_data.append({'n': num, 'en': title_en, 'he': title_he, 'lv': lv, 'tier': tier, 'slides': n, 'b64': b64})

print(f'TOTAL SLIDES: {total}')

payload = ',\n'.join(
    '{n:%d,en:%s,he:%s,lv:%s,tier:%s,slides:%d,b64:"%s"}' % (
        d['n'], json.dumps(d['en'], ensure_ascii=False), json.dumps(d['he'], ensure_ascii=False),
        json.dumps(d['lv']), json.dumps(d['tier'], ensure_ascii=False), d['slides'], d['b64'])
    for d in decks_data)

levels_js = ',\n'.join('{n:%d,name:%s,c:"%s"}' % (n, json.dumps(name), c) for n, name, c in LEVELS)

SHELL = r'''<!DOCTYPE html>
<!--
  RavTech · Agentic Engineering — all five session decks in one self-contained file.

  GENERATED SNAPSHOT — do not hand-edit. Each session's deck is embedded verbatim
  (base64, UTF-8) and mounted in its own same-origin iframe, so every slide renders
  exactly as it does in its own file. Session 1's screenshots are inlined as data: URIs.

  Rebuild whenever any course/session-N/RavTech-SessionN-*.html changes:
      python3 course/syllabus/build-all-sessions.py
-->
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>RavTech · Agentic Engineering — All 5 Sessions</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
:root{--navy:#0a1f3d;--blue:#1e4d8b;--cyan:#00c8ff;--accent:#ff7a00}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;overflow:hidden;background:#050d1c;font-family:'Heebo',system-ui,-apple-system,sans-serif}
#frames{position:fixed;inset:0}
#frames iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:none;background:#050d1c}
#frames iframe.on{display:block}

/* ── boot / loading ─────────────────────────────────────── */
#boot{position:fixed;inset:0;display:grid;place-items:center;z-index:200;
  background:radial-gradient(130% 130% at 50% 0%,#0c2244,#050d1c 70%);color:#fff;transition:opacity .35s}
#boot.gone{opacity:0;pointer-events:none}
#boot .bw{text-align:center;max-width:640px;padding:0 30px}
#boot h1{font-size:34px;font-weight:900;letter-spacing:-.6px;margin-bottom:10px}
#boot h1 span{background:linear-gradient(120deg,var(--cyan),var(--accent));-webkit-background-clip:text;background-clip:text;color:transparent}
#boot p{color:#8fa6c4;font-size:15px;margin-bottom:26px}
#boot .bar{height:4px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden}
#boot .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--cyan),var(--accent));transition:width .3s}
#boot .st{margin-top:12px;font-family:'JetBrains Mono',monospace;font-size:12px;color:#6f86a8}

/* ── bottom pill: session tabs + global counter ─────────── */
#barwrap{position:fixed;left:0;right:0;bottom:14px;height:0;z-index:120;pointer-events:none}
html:fullscreen #barwrap,html:-webkit-full-screen #barwrap{z-index:2147483647}
#bar{position:absolute;bottom:0;left:0;pointer-events:auto;
  display:flex;align-items:center;gap:3px;padding:5px 6px;border-radius:14px;
  max-width:calc(100vw - 20px);
  background:#0b1c38;border:1px solid rgba(255,255,255,.16);
  box-shadow:0 12px 34px rgba(0,0,0,.55);
  transition:opacity .2s ease,visibility .2s;direction:ltr}
#bar.hide{opacity:0;visibility:hidden;pointer-events:none}
#bar.pin{border-color:rgba(0,200,255,.45)}
html:fullscreen #gmap,html:fullscreen #help{z-index:2147483646}
#bar button{font:inherit;font-size:12px;font-weight:700;color:#a9bcd6;background:transparent;
  border:1px solid transparent;border-radius:9px;padding:6px 8px;cursor:pointer;white-space:nowrap;
  display:flex;align-items:center;gap:5px;transition:.15s}
#bar button:hover{background:rgba(255,255,255,.12);color:#fff;border-color:rgba(0,200,255,.35)}
#bar button:active{transform:translateY(1px)}
#bar button:focus-visible{outline:2px solid var(--cyan);outline-offset:1px}
#bar button.on{background:linear-gradient(135deg,var(--blue),#2b6cc0);color:#fff;
  border-color:rgba(0,200,255,.45);box-shadow:0 3px 12px rgba(0,200,255,.22)}
#bar button .sn{font-family:'JetBrains Mono',monospace;font-size:10px;opacity:.8}
#bar .sep{width:1px;height:20px;background:rgba(255,255,255,.15);margin:0 2px;flex:none}
#bar button .lvp{font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:700;
  color:#fff;background:var(--lc);border-radius:5px;padding:2px 5px;letter-spacing:.2px;
  line-height:1;opacity:.92}
#bar button.on .lvp{opacity:1;box-shadow:0 0 0 1px rgba(255,255,255,.28)}
@media (min-width:1400px){
  #bar{gap:5px}
  #bar button{padding:6px 11px;gap:6px}
  #gcount .cw{display:inline}
}
#gcount{font-family:'JetBrains Mono',monospace;font-size:11px;color:#7f96b6;padding:0 6px;white-space:nowrap}
#gcount b{color:var(--cyan);font-weight:700}

/* ── global map (all 230 slides) ────────────────────────── */
#gmap{position:fixed;inset:0;z-index:150;background:rgba(5,13,28,.97);display:none;
  overflow:auto;padding:22px 26px 40px;direction:ltr}
#gmap.on{display:block}
#gmap .gh{display:flex;align-items:center;gap:14px;margin-bottom:18px;position:sticky;top:-22px;
  background:rgba(5,13,28,.97);padding:6px 0 12px;z-index:2}
#gmap .gh h2{color:#fff;font-size:20px;font-weight:800}
#gmap .gh .hs{color:#7f96b6;font-size:12.5px}
#gmap .gh button{margin-left:auto;font:inherit;font-size:12px;font-weight:700;color:#a9bcd6;
  background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:9px;padding:6px 13px;cursor:pointer}
#gmap .sec{margin:0 0 20px}
#gmap .sec h3{color:#fff;font-size:14px;font-weight:800;margin-bottom:9px;display:flex;align-items:center;gap:9px}
#gmap .sec h3 i{width:9px;height:9px;border-radius:50%;flex:none;font-style:normal}
#gmap .sec h3 em{font-style:normal;color:#7f96b6;font-weight:600;font-size:11.5px;font-family:'JetBrains Mono',monospace}
#gmap .sec h3 .lvs{display:inline-flex;align-items:center;gap:4px}
#gmap .sec h3 .lvs b{font-family:'JetBrains Mono',monospace;font-size:9.5px;color:#fff;
  border-radius:5px;padding:2px 6px;line-height:1;font-weight:700}
#gmap .sec h3 .lvs u{text-decoration:none;color:#8fa6c4;font-weight:600;font-size:11.5px;margin-left:3px}
#gmap .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:7px}
#gmap .c{background:#fff;border-radius:8px;padding:7px 9px;cursor:pointer;border:2px solid transparent;
  min-height:56px;display:flex;flex-direction:column;gap:2px;transition:.12s}
#gmap .c:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(0,0,0,.45)}
#gmap .c.now{border-color:var(--cyan);box-shadow:0 0 0 3px rgba(0,200,255,.25)}
#gmap .c .n{font-family:'JetBrains Mono',monospace;font-size:9.5px;color:#8899b0;font-weight:700}
#gmap .c .tp{font-size:8.5px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#gmap .c .tt{font-size:11px;font-weight:700;color:#0b1a33;line-height:1.22;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#help{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:160;display:none;
  background:rgba(8,22,46,.97);border:1px solid rgba(255,255,255,.16);border-radius:16px;
  padding:22px 26px;color:#cfe0f5;box-shadow:0 24px 60px rgba(0,0,0,.6);direction:ltr;min-width:330px}
#help{position:fixed}
#help.on{display:block}
#help h3{color:#fff;font-size:16px;margin-bottom:14px;padding-right:30px}
#helpX{position:absolute;top:10px;right:11px;width:28px;height:28px;line-height:1;
  font:400 20px/1 'Heebo',system-ui,sans-serif;color:#9fb4d0;cursor:pointer;
  background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16);border-radius:8px;
  display:flex;align-items:center;justify-content:center;transition:.15s}
#helpX:hover{background:rgba(255,255,255,.16);color:#fff;border-color:rgba(0,200,255,.45)}
#helpX:focus-visible{outline:2px solid var(--cyan);outline-offset:1px}
#help table{border-collapse:collapse;font-size:13px}
#help td{padding:4px 0}
#help td:first-child{padding-right:18px}
#help kbd{font-family:'JetBrains Mono',monospace;font-size:11px;background:rgba(255,255,255,.1);
  border:1px solid rgba(255,255,255,.18);border-radius:5px;padding:2px 7px;color:#fff}
#help .hlv{display:flex;align-items:center;gap:5px;padding:3px 0;font-size:12px}
#help .hlv .hs{font-family:'JetBrains Mono',monospace;font-size:10.5px;color:#7f96b6;width:20px}
#help .hlv b{font-family:'JetBrains Mono',monospace;font-size:9.5px;color:#fff;
  border-radius:5px;padding:2px 5px;line-height:1;font-weight:700}
#help .hlv .hn{color:#cfe0f5;margin-left:4px}
.cw{display:none}
#help .hlv .ht{margin-left:auto;font-size:10.5px;color:#6f86a8;padding-left:14px;white-space:nowrap}
@media print{#bar,#gmap,#help,#boot{display:none!important}}
</style>
</head>
<body>

<div id="frames"></div>

<div id="barwrap"><div id="bar"></div></div>

<div id="gmap"><div class="gh"><h2>All Sessions · Slide Map</h2>
  <span class="hs" id="gmapSub"></span>
  <button onclick="toggleMap()">Close (G)</button></div>
  <div id="gmapBody"></div></div>

<div id="help"><button id="helpX" onclick="toggleHelp()" title="Close (Esc)" aria-label="Close">&times;</button><h3>Keyboard</h3><table>
<tr><td><kbd>→</kbd> <kbd>←</kbd> <kbd>Space</kbd></td><td>Next / previous slide — crosses session boundaries automatically</td></tr>
<tr><td><kbd>1</kbd>…<kbd>5</kbd></td><td>Jump to session 1–5</td></tr>
<tr><td><kbd>G</kbd></td><td>Global slide map — all __TOTAL__ slides of the course</td></tr>
<tr><td><kbd>O</kbd></td><td>Current session's own overview &middot; <kbd>M</kbd> Session 2's flow map</td></tr>
<tr><td><kbd>N</kbd></td><td>Presenter notes · <kbd>L</kbd> English / עברית</td></tr>
<tr><td><kbd>F</kbd></td><td>Fullscreen (whole shell — bar stays visible) · <kbd>B</kbd> pin/unpin this bar · <kbd>?</kbd> this help</td></tr>
<tr><td><kbd>Home</kbd> <kbd>End</kbd></td><td>First / last slide of the whole course</td></tr>
</table>
<h3 style="margin:18px 0 10px">The 8 Levels &rarr; 5 sessions</h3>
<div id="helpLv"></div></div>

<div id="boot"><div class="bw">
  <h1>Agentic Engineering with <span>Claude Code</span></h1>
  <p>RavTech · all five sessions, one deck — __TOTAL__ slides</p>
  <div class="bar"><i id="bootBar"></i></div>
  <div class="st" id="bootSt">decoding…</div>
</div></div>

<script>
const DECKS=[
__PAYLOAD__
];
/* The 8 Levels of Agentic Engineering (course/syllabus/RavTech-8-Levels-Overview.html) */
const LEVELS=[
__LEVELS__
];
const LV=Object.fromEntries(LEVELS.map(l=>[l.n,l]));
function lvRange(lv){return lv.length===1?'L'+lv[0]:'L'+lv[0]+'–'+lv[lv.length-1];}
function lvNames(lv){return lv.map(n=>'L'+n+' '+LV[n].name).join(' · ');}
const TOTAL=__TOTAL__;
const OFFSETS=[];{let a=0;for(const d of DECKS){OFFSETS.push(a);a+=d.slides;}}

const framesEl=document.getElementById('frames');
let cur=0;                       // active deck index
const frames=[];                 // iframe elements
const ready=[];                  // deck loaded?

/* ── decode base64 as UTF-8 (atob alone mangles Hebrew) ── */
function dec(b64){
  const bin=atob(b64), u=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  return new TextDecoder('utf-8').decode(u);
}

/* ── mount one deck into an about:blank iframe (same-origin) ── */
function mount(i,cb){
  if(frames[i]){cb&&cb();return;}
  const f=document.createElement('iframe');
  f.setAttribute('allowfullscreen','');
  f.setAttribute('allow','fullscreen');
  f.dataset.deck=i;
  framesEl.appendChild(f);
  frames[i]=f;
  const doc=f.contentDocument;
  doc.open();doc.write(dec(DECKS[i].b64));doc.close();
  const finish=()=>{ready[i]=true;wire(i);cb&&cb();};
  if(doc.readyState==='complete')setTimeout(finish,0);
  else f.contentWindow.addEventListener('load',finish);
}

/* ── attach shell keyboard handling inside a mounted deck ── */
function wire(i){
  const w=frames[i].contentWindow, d=frames[i].contentDocument;
  d.addEventListener('keydown',e=>onKey(e,i),true);
  // keep the global counter live as the deck navigates internally
  const c=d.getElementById('counter');
  if(c)new w.MutationObserver(()=>paint()).observe(c,{childList:true,subtree:true,characterData:true});
  d.addEventListener('click',ev=>{
    const fb=ev.target.closest&&ev.target.closest('[data-act="full"]');
    if(fb){ev.preventDefault();ev.stopPropagation();toggleFull();return;}
    if(document.getElementById('help').classList.contains('on'))toggleHelp();
    paint();
  },true);
  watchBar(w);
  // a language toggle in one deck must reach every already-mounted deck
  new w.MutationObserver(()=>{
    const l=d.documentElement.getAttribute('lang')==='he'?'he':'en';
    if(l!==lang){lang=l;spreadLang(i);}
  }).observe(d.documentElement,{attributes:true,attributeFilter:['lang','dir']});
  applyLang(i);
}

/* The decks declare `si`/`slides` with let/const, so they are NOT on window.
   Their #counter ("N / M") is the reliable read-out, kept live by render(). */
function deckRead(i){
  const d=frames[i]&&frames[i].contentDocument;
  const c=d&&d.getElementById('counter');
  const m=c&&/(\d+)\s*\/\s*(\d+)/.exec(c.textContent||'');
  if(m)return{pos:+m[1]-1,total:+m[2]};
  return{pos:0,total:DECKS[i]?DECKS[i].slides:1};
}
function deckPos(i){return deckRead(i).pos;}

/* ── language stays in sync across all five decks ── */
let lang=(function(){try{return localStorage.getItem('rtCourseLang')==='he'?'he':'en';}catch(e){return 'en';}})();
{const q=new URLSearchParams(location.search); if(q.get('lang')==='he')lang='he'; if(q.get('lang')==='en')lang='en';}
function applyLang(i){
  const f=frames[i]; if(!f||!ready[i])return;
  const w=f.contentWindow, d=f.contentDocument;
  const now=d.documentElement.getAttribute('lang')==='he'?'he':'en';
  if(now===lang)return;
  if(typeof w.setLang==='function')w.setLang(lang,true);
}
function spreadLang(from){ frames.forEach((f,k)=>{ if(k!==from)applyLang(k); }); }

/* ── fullscreen must cover the SHELL, not just the active iframe ──
   Each deck's own F key / ⛶ button calls requestFullscreen() on ITS document,
   which leaves the session bar (and the map/help) outside the fullscreen element
   and therefore invisible. We intercept both and fullscreen the shell instead. */
function isFull(){return !!(document.fullscreenElement||document.webkitFullscreenElement);}
function toggleFull(){
  const el=document.documentElement;
  if(!isFull()){
    const rq=el.requestFullscreen||el.webkitRequestFullscreen;
    if(rq)Promise.resolve(rq.call(el)).catch(()=>{});
  }else{
    const ex=document.exitFullscreen||document.webkitExitFullscreen;
    if(ex)Promise.resolve(ex.call(document)).catch(()=>{});
  }
  setTimeout(paint,120);
}
document.addEventListener('fullscreenchange',()=>setTimeout(()=>{paint();centerBar();},80));
function isRTL(){
  const d=frames[cur]&&frames[cur].contentDocument;
  return d?d.documentElement.getAttribute('dir')==='rtl':false;
}

/* ── show deck i at slide s ("first" | "last" | number) ── */
function show(i,s){
  if(i<0||i>=DECKS.length)return;
  mount(i,()=>{
    frames.forEach((f,k)=>{if(f)f.classList.toggle('on',k===i);});
    cur=i;
    const w=frames[i].contentWindow, tot=deckRead(i).total;
    if(typeof w.goto==='function'){
      const t = s==='last' ? tot-1 : (s==='first'||s==null?0:Math.max(0,Math.min(tot-1,s)));
      w.goto(t);
    }
    try{w.focus();}catch(e){}
    paint();
  });
}

/* ── cross-session forward / back ── */
function fwd(){
  const w=frames[cur].contentWindow, r=deckRead(cur);
  if(r.pos<r.total-1){w.next();paint();}
  else if(cur<DECKS.length-1)show(cur+1,'first');
}
function back(){
  const w=frames[cur].contentWindow, r=deckRead(cur);
  if(r.pos>0){w.prev();paint();}
  else if(cur>0)show(cur-1,'last');
}

/* ── keyboard (bound in parent AND inside every deck) ── */
const NAVKEYS=['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','PageDown','PageUp',' ','Spacebar','Home','End'];
function onKey(e,from){
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const k=e.key;
  // session jump 1–5
  if(/^[1-5]$/.test(k)){e.preventDefault();e.stopPropagation();show(+k-1,'first');return;}
  if(k==='g'||k==='G'||k==='ע'){e.preventDefault();e.stopPropagation();toggleMap();return;}
  if(k==='?'||k==='/'){e.preventDefault();e.stopPropagation();toggleHelp();return;}
  if(k==='f'||k==='F'||k==='כ'){e.preventDefault();e.stopPropagation();toggleFull();return;}
  if(k==='b'||k==='B'||k==='נ'){e.preventDefault();e.stopPropagation();pinBar();return;}
  if(k==='Escape'){
    if(document.getElementById('gmap').classList.contains('on')){e.preventDefault();e.stopPropagation();toggleMap();return;}
    if(document.getElementById('help').classList.contains('on')){e.preventDefault();e.stopPropagation();toggleHelp();return;}
    return;
  }
  if(document.getElementById('gmap').classList.contains('on'))return;
  if(!NAVKEYS.includes(k))return;                 // let the deck handle O / N / L / F itself
  // the deck's own overview is open → let it handle its arrows
  const d=frames[cur]&&frames[cur].contentDocument;
  const ov=d&&d.getElementById('overview');
  if(ov&&ov.classList.contains('on'))return;
  const rtl=isRTL();
  let dir=0;
  if(k==='ArrowRight')dir=rtl?-1:1;
  else if(k==='ArrowLeft')dir=rtl?1:-1;
  else if(k==='ArrowDown'||k==='PageDown'||k===' '||k==='Spacebar')dir=1;
  else if(k==='ArrowUp'||k==='PageUp')dir=-1;
  else if(k==='Home'){e.preventDefault();e.stopPropagation();show(0,'first');return;}
  else if(k==='End'){e.preventDefault();e.stopPropagation();show(DECKS.length-1,'last');return;}
  e.preventDefault();e.stopPropagation();
  dir>0?fwd():back();
}
document.addEventListener('keydown',e=>onKey(e,-1),true);
document.addEventListener('mousedown',e=>{
  const h=document.getElementById('help');
  if(h.classList.contains('on')&&!h.contains(e.target)&&!e.target.closest('#bar'))toggleHelp();
},true);

/* ── the ladder, rendered into the help popup ── */
(function(){
  const h=document.getElementById('helpLv');
  h.innerHTML=DECKS.map(d=>'<div class="hlv"><span class="hs">S'+d.n+'</span>'
    +d.lv.map(n=>'<b style="background:'+LV[n].c+'">L'+n+'</b>').join('')
    +'<span class="hn">'+d.lv.map(n=>LV[n].name).join(' · ')+'</span>'
    +'<span class="ht">'+d.tier+'</span></div>').join('');
})();

/* ── bottom bar ── */
function buildBar(){
  const b=document.getElementById('bar');
  b.innerHTML='';
  DECKS.forEach((d,i)=>{
    const btn=document.createElement('button');
    btn.type='button';
    btn.innerHTML='<span class="sn">S'+d.n+'</span>'+d.en
      +'<span class="lvp" style="--lc:'+LV[d.lv[d.lv.length-1]].c+'">'+lvRange(d.lv)+'</span>';
    btn.title='Session '+d.n+' · '+d.en+'\n'+lvNames(d.lv)+'  ('+d.tier+')'
      +'\nJump to slide 1 of '+d.slides+'   (key '+d.n+')';
    btn.onclick=e=>{e.preventDefault();e.stopPropagation();show(i,'first');};
    b.appendChild(btn);
  });
  const sep=document.createElement('span');sep.className='sep';b.appendChild(sep);
  const g=document.createElement('span');g.id='gcount';b.appendChild(g);
  const mb=document.createElement('button');mb.type='button';mb.textContent='Map';mb.title='Slide map of all '+TOTAL+' slides (G)';mb.onclick=e=>{e.stopPropagation();toggleMap();};b.appendChild(mb);
  const hb=document.createElement('button');hb.type='button';hb.textContent='?';hb.title='Keyboard shortcuts';hb.onclick=e=>{e.stopPropagation();toggleHelp();};b.appendChild(hb);
}
function paint(){
  const btns=document.querySelectorAll('#bar button');
  DECKS.forEach((d,i)=>{if(btns[i])btns[i].classList.toggle('on',i===cur);});
  const p=deckPos(cur), g=OFFSETS[cur]+p+1, d=DECKS[cur];
  const el=document.getElementById('gcount');
  if(el)el.innerHTML='S'+d.n+' <b>'+(p+1)+'</b>/'+d.slides+' · <span class="cw">course </span><b>'+g+'</b>/'+TOTAL;
  markMap(g-1);
}

/* ── global slide map ── */
let mapBuilt=false;
function buildMap(){
  if(mapBuilt)return;
  const body=document.getElementById('gmapBody');
  const hues=['#1e4d8b','#0f7f6c','#8a4bbf','#b3560f','#0b6ea8'];
  let pending=DECKS.length;
  DECKS.forEach((d,i)=>{
    const sec=document.createElement('div');sec.className='sec';
    sec.innerHTML='<h3><i style="background:'+hues[i]+'"></i>Session '+d.n+' · '+d.en
      +' <span class="lvs">'+d.lv.map(n=>'<b style="background:'+LV[n].c+'">L'+n+'</b>').join('')
      +'<u>'+lvNames(d.lv)+'</u></span>'
      +' <em>'+d.slides+' slides</em></h3><div class="grid" id="gg'+i+'"></div>';
    body.appendChild(sec);
    mount(i,()=>{
      const doc=frames[i].contentDocument, grid=document.getElementById('gg'+i);
      const ss=doc.querySelectorAll('#stage > section.slide');
      ss.forEach((s,j)=>{
        const kEl=s.querySelector('.s-kicker'), tEl=s.querySelector('.s-title');
        const txt=el=>{if(!el)return'';const en=el.querySelector('.t-en');return (en?en.textContent:el.textContent).trim();};
        const c=document.createElement('div');c.className='c';c.dataset.g=OFFSETS[i]+j;
        c.innerHTML='<span class="n">'+(OFFSETS[i]+j+1)+' · S'+d.n+'/'+(j+1)+'</span>'
          +'<div class="tp" style="color:'+hues[i]+'">'+(txt(kEl)||'—')+'</div>'
          +'<div class="tt">'+(txt(tEl)||(s.classList.contains('hero')?'Title':(s.classList.contains('section')?'Section':'Slide')))+'</div>';
        c.onclick=()=>{toggleMap();show(i,j);};
        grid.appendChild(c);
      });
      if(--pending===0){mapBuilt=true;markMap(OFFSETS[cur]+deckPos(cur));}
    });
  });
  document.getElementById('gmapSub').textContent=TOTAL+' slides · click any card to jump';
}
function markMap(g){
  document.querySelectorAll('#gmap .c').forEach(c=>c.classList.toggle('now',+c.dataset.g===g));
}
function toggleMap(){
  const m=document.getElementById('gmap');
  if(!m.classList.contains('on')){buildMap();m.classList.add('on');
    setTimeout(()=>{const n=m.querySelector('.c.now');if(n)n.scrollIntoView({block:'center'});},120);
    window.focus();}
  else{m.classList.remove('on');try{frames[cur].contentWindow.focus();}catch(e){}}
}
function toggleHelp(){
  const h=document.getElementById('help');
  h.classList.toggle('on');
  if(!h.classList.contains('on')){try{frames[cur].contentWindow.focus();}catch(e){}}else window.focus();
}

/* ── boot: mount session 1, prefetch the rest in idle time ── */
buildBar();
(function boot(){
  const bar=document.getElementById('bootBar'), st=document.getElementById('bootSt');
  bar.style.width='18%';st.textContent='mounting Session 1…';
  mount(0,()=>{
    show(0,'first');
    bar.style.width='55%';st.textContent='Session 1 ready';
    setTimeout(()=>{document.getElementById('boot').classList.add('gone');},260);
    let i=1;
    (function nxt(){
      if(i>=DECKS.length){bar.style.width='100%';return;}
      const k=i++;
      mount(k,()=>{bar.style.width=(55+9*k)+'%';nxt();});
    })();
  });
})();

/* ── deep link: ?s=3&n=12 (session 3, slide 12) or ?g=140 (global) ── */
(function(){
  const q=new URLSearchParams(location.search);
  if(q.has('g')){
    const g=Math.max(1,Math.min(TOTAL,+q.get('g')))-1;
    let i=0;while(i<DECKS.length-1&&g>=OFFSETS[i+1])i++;
    setTimeout(()=>show(i,g-OFFSETS[i]),400);
  }else if(q.has('s')){
    const i=Math.max(1,Math.min(DECKS.length,+q.get('s')))-1;
    const n=q.has('n')?+q.get('n')-1:0;
    setTimeout(()=>show(i,n),400);
  }
})();
/* ── bar auto-hides so it never covers the slide footer ── */
const barEl=document.getElementById('bar');
function centerBar(){
  // offsetWidth is integral, so a rounded left keeps every glyph on a whole pixel
  barEl.style.left=Math.max(10,Math.round((innerWidth-barEl.offsetWidth)/2))+'px';
}
let barPinned=false, barTimer=null;
function peekBar(){
  if(barPinned){barEl.classList.remove('hide');clearTimeout(barTimer);return;}
  barEl.classList.remove('hide');
  clearTimeout(barTimer);
  barTimer=setTimeout(()=>{if(!barPinned&&!barEl.matches(':hover'))barEl.classList.add('hide');
centerBar();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(centerBar);
addEventListener('resize',centerBar);},2600);
}
function hideBar(){
  if(barPinned)return;
  clearTimeout(barTimer);
  barTimer=setTimeout(()=>{if(!barPinned&&!barEl.matches(':hover'))barEl.classList.add('hide');
centerBar();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(centerBar);
addEventListener('resize',centerBar);},450);
}
function pinBar(){barPinned=!barPinned;barEl.classList.toggle('pin',barPinned);peekBar();
  if(barPinned){barEl.classList.remove('hide');clearTimeout(barTimer);}}
function watchBar(win){
  // Mouse only: pointing at the bottom strip of the screen reveals the bar.
  // Keystrokes deliberately do NOT reveal it — presenting shouldn't flash chrome.
  win.addEventListener('mousemove',e=>{
    const h=(win===window?innerHeight:win.innerHeight);
    if(e.clientY>h-90)peekBar();
    else if(!barPinned&&!barEl.matches(':hover'))hideBar();
  },true);
  win.addEventListener('mouseleave',()=>{if(!barPinned)hideBar();},true);
}
watchBar(window);
barEl.addEventListener('mouseenter',()=>{clearTimeout(barTimer);barEl.classList.remove('hide');});
barEl.addEventListener('mouseleave',hideBar);
barEl.classList.add('hide');
centerBar();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(centerBar);
addEventListener('resize',centerBar);
window.addEventListener('resize',paint);
</script>
</body>
</html>
'''

shell = SHELL.replace('__PAYLOAD__', payload).replace('__LEVELS__', levels_js).replace('__TOTAL__', str(total))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(shell)
print(f'\nWROTE {OUT}  ({os.path.getsize(OUT)//1024} KB)')
