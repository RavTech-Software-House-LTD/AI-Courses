import type { Register } from 'claude-code'

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'fb-info', description: 'Package and branch, from files and git' })
    await $.command.register({ name: 'fb-latest', description: 'Latest version of an npm package', argumentHint: '<package>' })

    // STORE: a JSON value kept between sessions
    const n = Number((await $.store.get('sessions')) ?? 0) + 1
    await $.store.set('sessions', n)
    $.ui.toast('session #' + n + ' with fb-background')

    // TIMER: every 30 s, outside any turn
    $.clock.every(30_000, async () => {
      const r = await $.process.run(['git', 'status', '--short', '.'])
      const changed = r.stdout.split('\n').filter(Boolean).length
      $.ui.status('changed files: ' + changed)
    })
    return next(e)
  })

  // FILES + PROCESSES: read a file, run a program
  on('command.run', { command: 'fb-info' }, async $ => {
    const pkg = JSON.parse(await $.fs.read('package.json'))
    const br = await $.process.run(['git', 'branch', '--show-current'])
    return { text: pkg.name + '@' + pkg.version + ' on ' + br.stdout.trim() }
  })

  // NETWORK: an HTTP request, the body read for you
  on('command.run', { command: 'fb-latest' }, async ($, e) => {
    const name = e.args.trim() || 'react'
    const r = await $.http.fetch('https://registry.npmjs.org/' + name + '/latest')
    return { text: r.ok ? name + ' ' + JSON.parse(r.text).version : 'HTTP ' + r.status }
  })

  // SOUND: speak when a long turn ends
  on('turn.complete', async ($, e, next) => {
    if (!e.agentId && e.durationMs > 30_000) void $.audio.speak('Claude is done')
    return next(e)
  })

  // SETTINGS-HOOK EVENT: the Stop hook, seen from a mod
  on('classic.Stop', async ($, e, next) => {
    $.ui.log('transcript: ' + e.transcript_path)
    return next(e)
  })
}
