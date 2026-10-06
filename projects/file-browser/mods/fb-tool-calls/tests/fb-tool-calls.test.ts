import { expect, test } from 'claude-code/testing'

test('blocks, rewrites and answers Bash calls', async ($, on) => {
  // Stand in for the engine and remember what reached it
  const ran: string[] = []
  on('tool.call', (_$, e) => {
    ran.push(String((e as { command?: string }).command))
    return { result: { stdout: 'ok', stderr: '', interrupted: false } }
  })

  const pushed = await $.tool.call({ tool: 'Bash', command: 'git push origin main --force' })
  expect(pushed.deny).toContain('No force pushes')

  const short = await $.tool.call({ tool: 'Bash', command: 'git push -f' })
  expect(short.deny).toContain('No force pushes')

  await $.tool.call({ tool: 'Bash', command: 'npm install' })
  expect(ran).toContain('npm install --no-audit --no-fund')

  const dev = await $.tool.call({ tool: 'Bash', command: 'npm run dev' })
  expect(JSON.stringify(dev.result)).toContain('presenter runs the dev server')

  // Only the rewritten install reached the engine
  expect(ran).toEqual(['npm install --no-audit --no-fund'])
})
