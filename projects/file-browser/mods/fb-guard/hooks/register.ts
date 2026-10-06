import type { Register } from 'claude-code'

// CLAUDE.md §1: human-managed files Claude must never edit
const PROTECTED = /(^|\/)(_bmad-output\/|\.claude\/settings\.json$|\.env)/

// Shared by every hook below: what one hook records, another shows
let calls = 0
const blocked: string[] = []

export const register: Register = on => {
  // Add /guard once the session starts
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'guard', description: 'Show what fb-guard has blocked' })
    return next(e)
  })

  // Observe every tool call: count it, then let it run
  on('tool.call', async ($, e, next) => {
    calls += 1
    $.ui.invalidate('ui.render')
    return next(e)
  })

  // Answer edits to protected files: no next(), so the tool never runs
  on('tool.call', { tool: ['Edit', 'Write'] }, async ($, e, next) => {
    const path = String((e as { file_path?: string }).file_path ?? '')
    if (!PROTECTED.test(path)) return next(e)
    blocked.push(path)
    $.ui.toast('fb-guard blocked an edit to ' + path)
    $.ui.invalidate('ui.render')
    return { deny: 'fb-guard: ' + path + ' is human-managed (CLAUDE.md §1). Propose the change in chat instead.' }
  }).catch(async () => ({ deny: 'fb-guard failed, so this edit was not run.' }))

  // /guard prints a summary in the transcript, with no Claude turn
  on('command.run', { command: 'guard' }, async () => ({
    text: blocked.length + ' blocked of ' + calls + ' tool calls' + (blocked.length ? ': ' + blocked.join(', ') : ''),
  }))

  // Draw one line in the band above the prompt
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (calls === 0 || e.props.hasSurvey) return next(e)
    const { Text } = $.ui.resolve(e)
    return Text({ dimColor: true, children: ['fb-guard · ' + calls + ' tool calls · ' + blocked.length + ' blocked'] })
  })
}
