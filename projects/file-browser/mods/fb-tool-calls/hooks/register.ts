import type { Register } from 'claude-code'

const RISKY = /\brm\s+-rf?\b|\bgit\s+reset\s+--hard\b/

export const register: Register = on => {
  // BLOCK: answer with { deny } — the command never runs
  on('tool.call', { tool: 'Bash', command: /git push.*(--force|\s-f\b)/ },
    async () => ({ deny: 'No force pushes here. Ask the user what to do.' }))

  // REWRITE: change the arguments, then let it run
  on('tool.call', { tool: 'Bash', command: /^npm (i|install)\b/ },
    async ($, e, next) =>
      next({ ...e, command: e.command + ' --no-audit --no-fund' }))

  // ANSWER: return a result yourself — nothing runs
  on('tool.call', { tool: 'Bash', command: /^npm run dev\b/ },
    async () => ({ result: {
      stdout: 'Skipped: the presenter runs the dev server.',
      stderr: '', interrupted: false } }))

  // REACT: let it run, then act on the result
  on('tool.call', { tool: ['Edit', 'Write'], file_path: /src\/lib\/sources\// },
    async ($, e, next) => {
      const r = await next(e)
      if (!r.deny && !r.isError) $.ui.toast('sources changed — run npm test')
      return r
    })

  // ASK: hold the call until the user picks
  on('tool.call', { tool: 'Bash', command: RISKY }, async ($, e, next) => {
    const pick = await $.ui.ask('Run ' + e.command + '?', ['Run it', 'Refuse'])
      .catch(() => 'Refuse')
    return pick === 'Run it' ? next(e) : { deny: 'The user refused.' }
  })

  // DECIDE: the permission answer — allow, ask or deny
  on('tool.check', { tool: 'Bash' }, async ($, e, next) => {
    const cmd = (e.input as { command?: string }).command ?? ''
    if (/^npm (test|run check)$/.test(cmd)) return { decision: 'allow' }
    return next(e)
  })
}
