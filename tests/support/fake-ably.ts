import { createHmac, timingSafeEqual } from 'node:crypto'
import { createServer, type IncomingMessage } from 'node:http'
import { WebSocketServer, type WebSocket } from 'ws'

/**
 * O mínimo do Ably, em localhost: confere chave e token de verdade, entrega avisos e sabe falhar.
 * Em `/push`, faz também o papel do serviço de push do navegador e, em `/reminders`, o do agendador,
 * que o verdadeiro prova em `workers/reminders`. Nenhum teste fala com os reais.
 */
export const FAKE_KEY = 'teste.chave:segredo-do-ably-falso'
export const FAKE_PORT = 3199 - Number(process.env.E2E_BAY ?? 0)
export const SCHEDULER_SECRET = 'segredo-do-agendador-so-para-testes'

// Números do protocolo do Ably.
const CONNECTED = 4
const ATTACH = 10
const ATTACHED = 11
const MESSAGE = 15
const ERROR = 9
const NACK = 2
const CAN_SUBSCRIBE = 1 << 18

type Notice = { id: string; name: string } & Record<string, unknown>
type Client = { socket: WebSocket; allowed: string[]; attached: Set<string> }

const [kid, secret] = FAKE_KEY.split(':') as [string, string]

/** Canais que o token deixa ouvir. Falha se a assinatura, o prazo ou a permissão estiverem errados. */
export function readToken(token: string, now = Date.now()) {
  const [head, claims, signature] = token.split('.') as [string, string, string]
  const expected = createHmac('sha256', secret).update(`${head}.${claims}`).digest()
  const given = Buffer.from(signature, 'base64url')
  if (given.length !== expected.length || !timingSafeEqual(given, expected))
    throw new Error('assinatura')
  const decode = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString())
  const body = decode(claims)
  if (decode(head).kid !== kid) throw new Error('chave')
  if (body.exp * 1000 <= now) throw new Error('vencido')
  const capability = JSON.parse(body['x-ably-capability']) as Record<string, string[]>
  return { claims: body as Record<string, unknown>, capability }
}

export async function startFakeAbly(port = FAKE_PORT) {
  const clients = new Set<Client>()
  const notices: Record<string, Notice[]> = {}
  /** Canais sem conexão nenhuma e canais em que a publicação falha. */
  const cut = new Set<string>()
  const failing = new Set<string>()
  let published = 0
  /** O que cada aparelho recebeu, ainda cifrado, e a resposta que ele dá. */
  const pushes: Record<string, { headers: IncomingMessage['headers']; data: Buffer }[]> = {}
  const pushStatus: Record<string, number> = {}

  /** Os pedidos ao agendador, e quantos dos próximos falham. */
  const alarms: { code: string; at: number }[] = []
  const scheduler = { failures: 0 }

  const body = async (request: IncomingMessage) => {
    let text = ''
    for await (const chunk of request) text += chunk
    return JSON.parse(text)
  }
  const server = createServer(async (request, response) => {
    const { pathname, searchParams } = new URL(request.url!, 'http://localhost')
    const [, area, name, action] = pathname.split('/').map(decodeURIComponent)
    const reply = (status: number, data: unknown = {}) =>
      response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(data))
    if (area === 'channels' && action === 'messages' && request.method === 'POST') {
      const basic = `Basic ${Buffer.from(FAKE_KEY).toString('base64')}`
      if (request.headers.authorization !== basic) return reply(401)
      // Como no serviço real: quem não se declara servidor conta como pessoa sem código.
      if (searchParams.get('clientType') !== 'server') return reply(401)
      if (failing.has(name!)) return reply(503)
      const notice = (await body(request)) as Notice
      const before = (notices[name!] ??= [])
      if (!before.some(({ id }) => id === notice.id)) {
        before.push(notice)
        const id = `fake:${published++}`
        for (const { socket, attached } of clients)
          if (attached.has(name!))
            socket.send(JSON.stringify({ action: MESSAGE, id, channel: name, messages: [notice] }))
      }
      return reply(201)
    }
    if (area === 'reminders' && request.method === 'PUT') {
      if (request.headers.authorization !== `Bearer ${SCHEDULER_SECRET}`) return reply(401)
      if (scheduler.failures-- > 0) return reply(503)
      alarms.push(await body(request))
      return reply(204)
    }
    if (area === 'push') {
      const chunks: Buffer[] = []
      for await (const chunk of request) chunks.push(chunk as Buffer)
      ;(pushes[name!] ??= []).push({ headers: request.headers, data: Buffer.concat(chunks) })
      return reply(pushStatus[name!] ?? 201)
    }
    // Controles dos testes.
    if (area === 'test' && action === 'alarms') return reply(200, alarms)
    if (area === 'test' && action === 'pushes') return reply(200, pushes[name!]?.length ?? 0)
    if (area === 'test') {
      if (action === 'notices') return reply(200, notices[name!] ?? [])
      if (action === 'listeners')
        return reply(200, [...clients].filter(({ attached }) => attached.has(name!)).length)
      if (action === 'fail') failing.add(name!)
      if (action === 'cut') {
        cut.add(name!)
        for (const { socket, allowed } of clients) if (allowed.includes(name!)) socket.terminate()
      }
      if (action === 'restore') [cut, failing].forEach((set) => set.delete(name!))
      return reply(200)
    }
    reply(area === 'ready' ? 200 : 404)
  })

  const sockets = new WebSocketServer({ server })
  sockets.on('connection', (socket, request) => {
    const query = new URL(request.url!, 'http://localhost').searchParams
    const send = (message: object) => socket.send(JSON.stringify(message))
    let allowed: string[]
    try {
      const { capability, claims } = readToken(
        query.get('accessToken') ?? query.get('access_token') ?? '',
      )
      if (!claims['x-ably-clientId']) throw new Error('sem clientId')
      allowed = Object.keys(capability).filter((channel) =>
        capability[channel]!.includes('message-subscribe'),
      )
    } catch {
      send({ action: ERROR, error: { code: 40140, statusCode: 401, message: 'token' } })
      return socket.close()
    }
    if (allowed.some((channel) => cut.has(channel))) return socket.terminate()
    const client: Client = { socket, allowed, attached: new Set() }
    clients.add(client)
    socket.on('close', () => clients.delete(client))
    socket.on('message', (data) => {
      const { action, channel, msgSerial } = JSON.parse(String(data))
      const denied = { code: 40160, statusCode: 401, message: 'sem permissão' }
      // O navegador nunca publica.
      if (action === MESSAGE) send({ action: NACK, msgSerial, count: 1, error: denied })
      if (action !== ATTACH) return
      if (!allowed.includes(channel)) return send({ action: ERROR, channel, error: denied })
      client.attached.add(channel)
      send({ action: ATTACHED, channel, flags: CAN_SUBSCRIBE, channelSerial: String(published) })
    })
    const id = crypto.randomUUID()
    send({
      action: CONNECTED,
      connectionId: id,
      connectionDetails: {
        connectionKey: id,
        maxIdleInterval: 0,
        connectionStateTtl: 120_000,
        maxMessageSize: 65_536,
      },
    })
  })
  await new Promise<void>((resolve) => server.listen(port, resolve))
  return {
    notices,
    failing,
    pushes,
    pushStatus,
    alarms,
    scheduler,
    stop: () => {
      for (const { socket } of clients) socket.terminate()
      sockets.close()
      return new Promise((resolve) => server.close(resolve))
    },
  }
}

// `node tests/support/fake-ably.ts`, como o Playwright o inicia.
if (process.argv[1]?.endsWith('fake-ably.ts')) await startFakeAbly()
