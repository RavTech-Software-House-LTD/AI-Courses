import { expect, test } from 'claude-code/testing'

test('refuses an edit to a protected file and lets other edits through', async ($, on) => {
  // Stand in for the engine: every tool call that reaches it succeeds
  on('tool.call', () => ({ result: 'ok' }))

  const refused = await $.tool.call({ tool: 'Edit', file_path: '_bmad-output/planning-artifacts/prd.md', old_string: 'a', new_string: 'b' })
  expect(refused.deny).toContain('human-managed')

  const allowed = await $.tool.call({ tool: 'Edit', file_path: 'src/App.tsx', old_string: 'a', new_string: 'b' })
  expect(allowed.deny).toBeUndefined()

  const answer = await $.command.run({ command: 'guard', args: '' })
  expect(answer.text).toContain('1 blocked of 2 tool calls')
})

test('draws the count in the band above the prompt, in the terminal and the desktop app', async ($, on) => {
  on('tool.call', () => ({ result: 'ok' }))
  await $.tool.call({ tool: 'Read', file_path: 'README.md' })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({
      plugin: 'fb-guard',
      surface,
      component: 'AbovePrompt',
      props: { hasSurvey: false, isWorking: false, maxRows: 3, bodyColumns: 80 },
    })
    expect(await ui.find({ type: 'Text', text: /fb-guard · 1 tool calls · 0 blocked/ })).toBeDefined()
    await ui.unmount()
  }
})
