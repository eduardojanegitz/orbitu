import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
export const SECRET = 'segredo-do-agendador-so-para-testes'

type Call = { at: number; code: string; authorization?: string }

/** O lugar do Orbitu: anota cada chamada e responde o que o teste pedir. */
export async function startApp() {
  const calls: Call[] = []
  const answers: number[] = []
  const server: Server = createServer(async (request, response) => {
    const at = Date.now()
    let text = ''
    for await (const chunk of request) text += chunk
    const body = JSON.parse(text)
    if (request.method === 'POST' && request.url === '/api/reminders')
      calls.push({ at, ...body, authorization: request.headers.authorization })
    response.writeHead(answers.shift() ?? 200, { location: '/outro' }).end()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  return { url, calls, answers, stop: () => server.close() }
}

/** O motor real da Cloudflare, nesta máquina e sem conta. */
export async function startWorker(appUrl: string, port: number, state?: string) {
  const folder = state ?? (await mkdtemp(join(tmpdir(), 'orbitu-agendador-')))
  const child = spawn(
    process.execPath,
    [
      join(root, 'node_modules/wrangler/bin/wrangler.js'),
      'dev',
      ...['--port', String(port), '--ip', '127.0.0.1', '--inspector-port', String(port + 1)],
      ...['--persist-to', folder, '--show-interactive-dev-session=false'],
      ...['--var', `APP_URL:${appUrl}`, '--var', `SCHEDULER_SECRET:${SECRET}`],
    ],
    { cwd: root, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] },
  )
  let log = ''
  for (const stream of [child.stdout!, child.stderr!]) stream.on('data', (data) => (log += data))
  const url = `http://127.0.0.1:${port}`
  for (let i = 0; ; i++) {
    if (
      await fetch(url).then(
        () => true,
        () => false,
      )
    )
      break
    if (i > 240 || child.exitCode !== null) throw new Error(`O agendador não subiu.\n${log}`)
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  return {
    folder,
    put: (body: unknown, authorization = `Bearer ${SECRET}`) =>
      fetch(`${url}/reminders`, {
        method: 'PUT',
        headers: { authorization },
        body: JSON.stringify(body),
      }).then(({ status }) => status),
    url,
    stop: async (keep = false) => {
      const closed = once(child, 'exit')
      child.kill()
      await closed
      if (!keep) await rm(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
    },
  }
}

export async function until(done: () => boolean, ms: number) {
  const end = Date.now() + ms
  while (!done()) {
    if (Date.now() > end) throw new Error('Passou do tempo.')
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
}
