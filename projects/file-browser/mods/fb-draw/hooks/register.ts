import type { Register } from 'claude-code'

// Shared by every hook below
const PANE = 'fb-recent'
let calls = 0
let recent: string[] = []

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'fb-pane',
      description: 'Open the recent-tools pane',
      immediate: true,
    })
    return next(e)
  })

  // STATUS LINE: one line under the prompt, replaced each time
  on('tool.call', async ($, e, next) => {
    calls += 1
    recent = [e.tool, ...recent].slice(0, 6)
    $.ui.status('last tool: ' + e.tool)
    $.ui.invalidate('ui.render')
    return next(e)
  })

  // LOG LINE: a dim transcript line that Claude doesn't read
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    $.ui.log('$ ' + e.command)
    return next(e)
  })

  // TOAST: a few seconds at the top right
  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    const r = await next(e)
    if (!r.deny) $.ui.toast('new file: ' + e.file_path)
    return r
  })

  // PANE: /fb-pane opens it, ui.render draws it
  on('command.run', { command: 'fb-pane' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Recent tools', focus: true })
    return {}
  })
  on('ui.render', { component: 'Pane' }, async ($, e, next) => {
    if (e.requestId !== PANE) return next(e)
    const { Box, Text, Button } = $.ui.resolve(e)
    const clear = () => { recent = []; $.ui.invalidate('ui.render') }
    return Box({ flexDirection: 'column', children: [
      ...recent.map(t => Text({ children: ['• ' + t] })),
      Button({ key: 'clear', label: 'Clear', hotkey: 'c', onPress: clear }),
    ] })
  })

  // BAND: one strip above the prompt
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (calls === 0) return next(e)
    const { Text } = $.ui.resolve(e)
    return Text({ dimColor: true, children: ['fb-draw · ' + calls + ' tool calls'] })
  })

  // REDRAW: Claude Code's own spinner, plus a suffix
  on('ui.render', { component: 'Spinner' }, async ($, e, next) =>
    next({ ...e, props: { ...e.props, suffix: ' · ' + calls + ' tools…' } }))
}
