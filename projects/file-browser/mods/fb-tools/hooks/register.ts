import type { EngineInterface, Register } from 'claude-code'

const SPINE = '_bmad-output/planning-artifacts/architecture/architecture-file-browser-2026-09-02/ARCHITECTURE-SPINE.md'

// The "### AD-n — title" heading for one decision number
async function findAd($: EngineInterface, n: string) {
  const spine = await $.fs.read(SPINE)
  const line = spine.split('\n').find(l => l.startsWith('### AD-' + n + ' '))
  return line ? line.slice(4) : 'No AD-' + n + ' in the spine'
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.tool.register({
      name: 'ad',
      description: 'Look up one architecture decision (AD-n) of this repo by its number',
      inputSchema: { type: 'object', properties: { n: { type: 'string' } }, required: ['n'] },
    })
    await $.command.register({ name: 'fb-ad', description: 'Show one architecture decision', argumentHint: '<n>' })
    await $.command.register({ name: 'fb-triage', description: 'Label a report: bug, feature or question', argumentHint: '<text>' })
    await $.command.register({ name: 'fb-tldr', description: 'One-line summary of this conversation' })
    await $.command.register({ name: 'fb-audit-soon', description: 'Start an architecture audit in one minute' })
    await $.command.register({ name: 'fb-ping', description: 'Ask another session for its status', argumentHint: '<session id>' })
    await $.command.register({ name: 'fb-id', description: 'Print this session\'s id, for /fb-ping' })
    return next(e)
  })

  // COMMAND: runs your code at once — no Claude turn
  on('command.run', { command: 'fb-ad' }, async ($, e) =>
    ({ text: await findAd($, e.args.trim()) }))

  // TOOL: Claude calls it as mcp__fb-tools__ad
  on('tool.call', { tool: 'mcp__fb-tools__ad' }, async ($, e) =>
    ({ result: await findAd($, String(e.n)) }))

  // MODEL: one prompt to a small model, outside the chat
  on('command.run', { command: 'fb-triage' }, async ($, e) => {
    const r = await $.model.complete({ model: 'haiku', maxTokens: 20,
      system: 'Reply with one word: bug, feature, or question.', prompt: e.args })
    return { text: 'Label: ' + (r.isAnswered ? r.text.trim() : 'unknown') }
  })

  // FORK: one question over this conversation
  on('command.run', { command: 'fb-tldr' }, async $ => {
    const r = await $.model.fork({ prompt: 'Summarize this conversation in one line.' })
    return { text: r.isAnswered ? r.text : 'No answer: ' + r.reason }
  })

  // START A TURN: submit a prompt from a timer
  on('command.run', { command: 'fb-audit-soon' }, async $ => {
    $.clock.after(60_000, () => void $.prompt.submit({
      text: 'Use the architecture-audit skill and list only the FAILs.' }))
    return { text: 'Audit starts in one minute.' }
  })

  // The id another session passes to /fb-ping
  on('command.run', { command: 'fb-id' }, async $ =>
    ({ text: 'session id: ' + await $.session.id() }))

  // MESSAGE: send text to another of your sessions
  on('command.run', { command: 'fb-ping' }, async ($, e) => {
    const sent = await $.session.send({
      to: { sessionId: e.args.trim() }, text: 'Status? One line.' })
    return { text: sent.isDelivered ? 'Sent.' : 'Not delivered: ' + sent.reason }
  })
}
