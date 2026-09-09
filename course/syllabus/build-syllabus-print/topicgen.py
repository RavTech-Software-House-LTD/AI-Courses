import re,html as H
SRC='/Users/netanele/repos/AI-Courses/course/syllabus/RavTech-Agentic-Engineering-Syllabus-10-Sessions-EN.html'
def load():
    h=open(SRC).read(); return h.split('<body>',1)[1].split('</body>')[0]
def txt(s): return H.unescape(re.sub(r'\s+',' ',re.sub(r'<[^>]+>','',s))).strip()
def clause(s):
    # first clause at a real boundary, never mid-phrase
    for sep in [' — ',' – ']:
        if sep in s: return s.split(sep)[0]
    if ': ' in s:
        head,rest=s.split(': ',1)
        return head if len(head)>=16 else s
    return s
def topic(li):
    full=txt(li); st=re.search(r'<strong>(.*?)</strong>',li,re.S)
    if st:
        lead=txt(st.group(1)).rstrip(' :—-')
        if len(lead)>=14: return lead
        rest=full.split(txt(st.group(1)),1)[-1].lstrip(' :—-–')
        return (lead+' — '+clause(rest)) if rest else lead
    return clause(full)
def shorten(t):
    t=re.sub(r'\s+—\s+,',' —',t).replace(' — and ',' and ')
    if len(t)<=62: return t
    for sep in ['; ','. ',', and ',', ']:
        i=t.find(sep)
        if 18<=i<=62: return t[:i]
    for sep in [' — ',' – ',': ']:      # no clean cut: drop the tail rather than dangle
        i=t.find(sep)
        if i>=8: return t[:i]
    return t[:62].rsplit(' ',1)[0]
OVERRIDE={'the spec is the artifact, the code is the build output':'The core inversion of SDD: spec is the artifact, code is the build output',
 'Rules':'Rules and scoping','four phases':'The four-phase pipeline: Analysis → Planning → Solutioning → Implementation',
 'project constitution':'The project constitution','Setting':'Setting, inspecting and clearing a goal',
 'Fixed interval':'Fixed-interval mode','Pushing events into a running session instead of asking on a timer':'Push events into a running session instead of polling',
 'Spawning an agent with a label, a phase, a model and an effort level':'Spawning an agent: label, phase, model, effort level',
 'Rules — and scoping':'Rules and scoping','tools, resources and prompts':'The three primitives: tools, resources and prompts',
 'Audit trails':'Audit trails, compliance evidence and observability',
 'The building blocks':'The building blocks of a workflow script',
 'Self-paced':'Self-paced mode — the agent picks its own delay',
 'The guiding principle':'The guiding principle: every token fights for its place',
 'The big picture':'MCP as the protocol that lets an agent operate your systems',
 'Custom slash commands':'Custom slash commands in .claude/commands/',
 'Setting':'Setting, inspecting and clearing a goal',
 'Implementation':'Implementation — sprint planning and the per-story build loop',
 'Bringing it together':'Bringing it together — the full ten-module pipeline',
 'The enhancement skills around it':'The enhancement skills: research notes, data models, API contracts'}
POST={'Resume — editing a script and re-running it replays the':'Resume — replay the cached prefix, re-run only what changed',
 # 'session' below is the Claude Code sense, not a course unit — disambiguated so the
 # syllabus never uses the word for anything but the product concept
 'Anatomy of a session':'Anatomy of a Claude Code session',
 'Subscribing to another session going idle':'Subscribing to another agent going idle',
 'Measuring ROI — lead time':'Measuring ROI — lead time, cycle time, defect rate, cost'}
def topics(block): return [POST.get(x,x) for x in [OVERRIDE.get(t, shorten(t)) for t in (topic(li) for li in re.findall(r'<li[^>]*>(.*?)</li>',block,re.S))]]
def sessions():
    body=load(); out=[]
    for m in re.finditer(r'<details class="session"[^>]*>(.*?)</details>',body,re.S):
        b=m.group(1)
        out.append({'num':txt(re.search(r'session-num">(.*?)</div>',b,re.S).group(1)),
                    'tag':txt(re.search(r'session-tag">(.*?)</span>',b,re.S).group(1)),
                    'title':txt(re.search(r'<h3[^>]*>(.*?)</h3>',b,re.S).group(1)),
                    'topics':topics(b)})
    return out
if __name__=='__main__':
    tot=0
    for s in sessions():
        c=sum(len(t)+3 for t in s['topics']); tot+=c
        print('=== S%s %s (%d)'%(s['num'],s['title'],c))
        for t in s['topics']: print('   ·',t)
    print('TOTAL',tot)
