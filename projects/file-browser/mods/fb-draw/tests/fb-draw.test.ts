import { expect, test } from 'claude-code/testing'

test('the band counts tool calls on terminal and desktop, and /fb-pane opens its pane', async ($, on) => {
  // Stand in for the engine: tool calls succeed, and $.ui.open records the pane id
  const panes: string[] = []
  on('tool.call', () => ({ result: 'ok' }))
  on('ui.open', (_$, e) => {
    panes.push((e as { id: string }).id)
    return { value: { isPlaced: true } }
  })

  await $.tool.call({ tool: 'Read', file_path: 'README.md' })
  await $.tool.call({ tool: 'Bash', command: 'ls' })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({
      plugin: 'fb-draw',
      surface,
      component: 'AbovePrompt',
      props: { hasSurvey: false, isWorking: false, maxRows: 3, bodyColumns: 80 },
    })
    expect(await ui.find({ type: 'Text', text: /fb-draw · 2 tool calls/ })).toBeDefined()
    await ui.unmount()
  }

  const opened = await $.command.run({ command: 'fb-pane', args: '' })
  expect(opened.text).toBeUndefined()
  expect(panes).toEqual(['fb-recent'])
})
