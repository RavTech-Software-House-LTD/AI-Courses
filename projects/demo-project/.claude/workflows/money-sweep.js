// money-sweep — a Dynamic Workflow (slides 19-28), saved so it runs as /money-sweep.
// (CODE audit — the billing-audit SKILL audits billing.db DATA; distinct names
// on purpose: both would otherwise register as the same /command.)
// Shape: scan (structured output) -> parallel audit fan-out (a barrier: the
// dimensions are merged before verification) -> pipeline verify (each finding
// independently re-checked — the bulk-migration pattern in miniature) ->
// synthesize. Plain JavaScript: no imports, the primitives are globals.
// Reports via log()/return only — writes NO files, so git stays clean.
export const meta = {
  name: 'money-sweep',
  description: 'Parallel money-safety audit of the billing code paths, with adversarial verification',
  phases: [
    { title: 'Scan', detail: 'find money-touching files' },
    { title: 'Audit', detail: 'three dimensions in parallel' },
    { title: 'Verify', detail: 'one skeptic per finding' },
    { title: 'Synthesize', detail: 'merge into one report' },
  ],
}

// Optional input: /money-sweep src/webhooks — the `args` global.
const TARGET = typeof args === 'string' && args.trim() ? args.trim() : 'src/'

const FINDINGS_SCHEMA = {
  type: 'object',
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          file: { type: 'string' },
          line: { type: 'integer' },
          issue: { type: 'string' },
          fix: { type: 'string' },
        },
        required: ['file', 'issue', 'fix'],
      },
    },
  },
  required: ['findings'],
}

const VERDICT_SCHEMA = {
  type: 'object',
  properties: {
    real: { type: 'boolean' },
    reason: { type: 'string' },
  },
  required: ['real', 'reason'],
}

phase('Scan')
const scan = await agent(
  `In ${TARGET}, list every file that touches money (amounts, prices, tax,
payments, subscriptions). Read any CLAUDE.md in the target tree for context.
Return the relative paths only.`,
  {
    label: 'scan:money-files',
    model: 'haiku',
    schema: {
      type: 'object',
      properties: { files: { type: 'array', items: { type: 'string' } } },
      required: ['files'],
    },
  },
)
const files = scan ? scan.files : []
log(`scan found ${files.length} money-touching files: ${files.join(', ')}`)

phase('Audit')
const DIMENSIONS = [
  {
    key: 'float-money',
    prompt: `Audit these files for float used for money (CLAUDE.md Forbidden #1) —
including float INTERMEDIATES later wrapped in Decimal: ${files.join(', ')}`,
  },
  {
    key: 'auth',
    prompt: `Audit these files for endpoints that skip or mishandle validateToken()
(CLAUDE.md Forbidden #3): ${files.join(', ')}`,
  },
  {
    key: 'decimal-edge',
    prompt: `Audit these files for Decimal/serialization boundary bugs — Decimal
built from float, float division of cents, money returned as JSON float
instead of string: ${files.join(', ')}`,
  },
]
// parallel() is a deliberate barrier: we need ALL dimensions' findings
// together to dedupe before paying for verification.
const audits = await parallel(
  DIMENSIONS.map((d) => () =>
    agent(d.prompt + '\nReport file, line, issue, and a one-line fix. Do not edit.', {
      label: `audit:${d.key}`,
      phase: 'Audit',
      model: 'sonnet',
      effort: 'low',
      schema: FINDINGS_SCHEMA,
    }),
  ),
)
const seen = new Set()
const findings = audits
  .filter(Boolean)
  .flatMap((a) => a.findings)
  .filter((f) => {
    const key = `${f.file}:${f.line ?? '?'}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  .slice(0, 6) // demo-scale cap — log truncation rather than hiding it
log(`audit produced ${seen.size} unique findings, verifying ${findings.length}`)

phase('Verify')
// pipeline(): each finding flows to its skeptic independently — no barrier.
const verified = await pipeline(findings, (f) =>
  agent(
    `Adversarially verify this claimed violation — try to REFUTE it by reading
the actual code: ${f.file}:${f.line ?? '?'} — ${f.issue}. Is it a real
CLAUDE.md violation in production code (not a docstring or comment)?`,
    { label: `verify:${f.file}`, phase: 'Verify', model: 'sonnet', schema: VERDICT_SCHEMA },
  ).then((v) => ({ ...f, verdict: v })),
)

phase('Synthesize')
const confirmed = verified.filter(Boolean).filter((f) => f.verdict && f.verdict.real)
const report = await agent(
  `Write a short markdown audit report for these CONFIRMED money-safety
violations (file:line — issue — fix), ordered by severity, with a one-line
executive summary on top:\n${JSON.stringify(confirmed, null, 2)}`,
  { label: 'synthesize:report', model: 'sonnet', effort: 'low' },
)
log(`confirmed ${confirmed.length}/${findings.length} findings`)
return { confirmed, report }
