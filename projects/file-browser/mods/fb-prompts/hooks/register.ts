import type { Register } from 'claude-code'

const SPINE = '_bmad-output/planning-artifacts/architecture/architecture-file-browser-2026-09-02/ARCHITECTURE-SPINE.md'

export const register: Register = on => {
  // REWRITE: expand a shorthand before Claude sees it
  on('prompt.submit', { text: /@spine/ }, async ($, e, next) =>
    next({ ...e, text: e.text.replaceAll('@spine', SPINE) }))

  // CONTEXT: a note only Claude reads, after the prompt
  on('prompt.submit', { text: /\bPR\b|pull request/i }, async ($, e, next) => {
    const b = await $.process.run(['git', 'branch', '--show-current'])
    const note = 'Current branch: ' + b.stdout.trim()
    return next({ ...e, context: [...(e.context ?? []), note] })
  })

  // DROP: never send what looks like an API key
  on('prompt.submit', { text: /sk-ant-[\w-]{10,}/ },
    async () => ({ drop: 'That looks like an API key — not sent.' }))

  // SYSTEM PROMPT: append a section of our own
  on('prompt.compose', async ($, e, next) => {
    const r = await next(e)
    const mine = { id: 'fb-prompts:ads', scope: 'session' as const,
      text: 'Cite architecture decisions as AD-n.' }
    return { ...r, sections: [...r.sections, mine] }
  })

  // SUBAGENT MODEL: send Explore subagents to Haiku
  on('agent.spawn', { subagentType: 'Explore' }, async ($, e, next) =>
    next({ ...e, model: 'haiku' }))

  // UNDER THE ANSWER: a line beneath Claude's reply
  on('turn.complete', async ($, e, next) => {
    const r = await next(e)
    if (e.agentId || e.isAborted) return r
    return { ...r, text: 'done in ' + Math.round(e.durationMs / 1000) + 's' }
  })
}
