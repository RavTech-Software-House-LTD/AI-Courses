// spine-sweep — a Dynamic Workflow (Level 7, "Dynamic Workflows" → "Workflow costs & limits").
//
// Saved here it becomes the /spine-sweep slash command; ad hoc you would type
// "ultracode audit src/ against the spine" and Claude would write a script like
// this one, show it for approval, then run it in the background (/workflows).
//
// Plain JavaScript. `agent`, `parallel`, `pipeline`, `phase`, `log`, `args`,
// `budget` are GLOBALS injected by the workflow runtime — there is no import
// line, and `node .claude/workflows/spine-sweep.js` fails by design (that is
// the "Workflow anatomy" demo). `meta` needs BOTH `name` and `description`. The name is deliberately not `architecture-audit`: a workflow and a
// skill with the same name would collide as the same /command.
//
// Shape: Scan (1 haiku) → Audit (3 dimensions in parallel — a barrier, so
// findings can be deduped before paying for verification) → Verify (one
// adversarial skeptic per finding, all at once; a one-stage pipeline, so it
// behaves exactly like parallel) → Synthesize (1 agent writes the report).
// Writes no files; log/return only.

export const meta = {
  name: 'spine-sweep',
  description: 'Fan out the file-browser architecture invariants over src/, adversarially verify each finding, and report',
  phases: [
    { title: 'Scan', detail: 'list the files worth auditing' },
    { title: 'Audit', detail: 'three invariants, one subagent each' },
    { title: 'Verify', detail: 'a skeptic tries to refute every finding' },
    { title: 'Synthesize', detail: 'one markdown report' },
  ],
};

const FINDINGS_SCHEMA = {
  type: 'object',
  required: ['findings'],
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object',
        required: ['file', 'line', 'rule', 'snippet', 'why'],
        properties: {
          file: { type: 'string' },
          line: { type: 'integer' },
          rule: { type: 'string' },
          snippet: { type: 'string' },
          why: { type: 'string' },
        },
      },
    },
  },
};

const VERDICT_SCHEMA = {
  type: 'object',
  required: ['real', 'reason'],
  properties: { real: { type: 'boolean' }, reason: { type: 'string' } },
};

const DIMENSIONS = [
  {
    key: 'layer-direction',
    prompt:
      'Under src/lib/ find every import of react, react-dom, src/state/ or src/components/. The core must be framework-free (src/lib/CLAUDE.md).',
  },
  {
    key: 'kind-discriminant',
    prompt:
      "Find every place a TreeNode is tested as folder-or-file by anything other than node.kind — `.children` truthiness, `'meta' in node`, an extension check (AD-18).",
  },
  {
    key: 'banned-apis',
    prompt:
      'Find every use of fetch(, XMLHttpRequest, localStorage, sessionStorage, indexedDB, createWritable, showSaveFilePicker, removeEntry or .move( anywhere under src/ (AD-12: no network, persistence or writes).',
  },
];

// ---- Setup -------------------------------------------------------------------
// root = folder to audit (`/spine-sweep <path>`, default src/).
// VERIFY_CAP = max findings sent to Verify: each one costs an agent.
const root = typeof args === 'string' && args.trim() ? args.trim() : 'src/';

// Token budget: `budget.total` is the turn's token target when one is set; without
// one it is null and `remaining()` is Infinity, so keep a static cap. On 2.1.323
// neither `/spine-sweep +200k` (that is `args`) nor `+500k` in a plain prompt set it.
const VERIFY_CAP = budget.total ? Math.max(3, Math.floor(budget.remaining() / 40_000)) : 12;
log(`verify cap: ${VERIFY_CAP}${budget.total ? ` (budget ${Math.round(budget.remaining() / 1000)}k tokens left)` : ' (no budget directive)'}`);

// ---- Scan -----------------------------------------------------------------
// 1 cheap Haiku agent lists the files worth auditing (paths only).
phase('Scan');
const scan = await agent(
  `List every .ts/.tsx file under ${root} that could hold a TreeNode test, an import, or a browser API call. Return relative paths only.`,
  {
    label: 'scan',
    phase: 'Scan',
    agentType: 'layer-reviewer', // read-only tools: without it the scan reaches for Bash and stalls on a permission prompt you cannot see from /workflows
    model: 'haiku',
    schema: { type: 'object', required: ['files'], properties: { files: { type: 'array', items: { type: 'string' } } } },
  },
);
log(`scan: ${scan.files.length} files`);

// ---- Audit (parallel = barrier: we need ALL findings before deduping) --------
// 3 agents at once, one per rule (layer direction, `kind` test, banned APIs).
// Each returns structured findings: file, line, rule, snippet, why.
phase('Audit');
const audits = await parallel(
  DIMENSIONS.map((d) => () =>
    agent(`${d.prompt}\n\nFiles to read: ${scan.files.join(', ')}\nReport file, 1-based line, rule="${d.key}", the offending snippet, and why it violates the rule. Report nothing speculative.`, {
      label: `audit:${d.key}`,
      phase: 'Audit',
      agentType: 'layer-reviewer', // reuse the read-only agent definition — its tool list caps this subagent
      model: 'sonnet',
      effort: 'low',
      schema: FINDINGS_SCHEMA,
    }),
  ),
);

// Merge all findings, drop failed agents and duplicates, cap the count.
const seen = new Set();
const findings = audits
  .filter(Boolean) // a failed agent comes back as null — skip it, don't crash the run
  .flatMap((a) => a.findings)
  .filter((f) => {
    const k = `${f.file}:${f.line}:${f.rule}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  })
  .slice(0, VERIFY_CAP); // cost cap — see VERIFY_CAP above
log(`audit: ${findings.length} unique findings`);

// ---- Verify (one-stage pipeline = same as parallel) -------------------------
// 1 skeptic per finding, all at once: reads the file and tries to REFUTE it.
// real=true only if it can't. Filters out the auditors' false alarms.
// `await` still waits for every skeptic. pipeline's "no barrier" only applies
// BETWEEN stages; the barrier that matters is Audit → Verify above.
phase('Verify');
const verified = (await pipeline(findings, (f) =>
  agent(
    `You are a skeptic. Try to REFUTE this finding by reading the file yourself:\n${JSON.stringify(f, null, 2)}\nIs it a genuine violation of the stated rule in file-browser's architecture (CLAUDE.md §1)? Answer real=true only if you could not refute it.`,
    { label: `verify:${f.file}:${f.line}`, phase: 'Verify', agentType: 'layer-reviewer', model: 'sonnet', schema: VERDICT_SCHEMA },
  ).then((v) => ({ ...f, verdict: v })),
)).filter(Boolean); // same null rule for a failed skeptic
const confirmed = verified.filter((f) => f.verdict?.real);
log(`verify: ${confirmed.length} confirmed, ${verified.length - confirmed.length} refuted`);

// ---- Synthesize -------------------------------------------------------------
// 1 agent writes the markdown report: summary, confirmed table, refuted list.
// Returned to the caller; no files written.
phase('Synthesize');
const report = await agent(
  `Write a short markdown report titled "Spine sweep — ${root}". Sections: Summary (one line), Confirmed findings (table: file:line · rule · snippet · one-line fix), Refuted (file:line · why refuted). Findings:\n${JSON.stringify({ confirmed, refuted: verified.filter((f) => !f.verdict?.real) }, null, 2)}`,
  { label: 'report', phase: 'Synthesize', model: 'sonnet' },
);

return { confirmed: confirmed.length, refuted: verified.length - confirmed.length, report };
