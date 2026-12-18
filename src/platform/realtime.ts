import { createHmac } from 'node:crypto'
import { readEnv } from './env'

/**
 * O Ably só avisa que algo mudou (ADR 0004). Daqui saem o aviso, sem conteúdo, e o token
 * temporário de leitura. A chave principal nunca deixa o servidor.
 */
export const isRealtimeOn = () => !!readEnv().ABLY_API_KEY

export const channelOf = (orbitId: string) => `orbit:${orbitId}`

const TOKEN_SECONDS = 60 * 60
const HOSTS = ['https://main.realtime.ably.net', 'https://main.a.fallback.ably-realtime.com']
const TIMEOUT_MS = 5000

function hosts() {
  const port = readEnv().ABLY_TEST_PORT
  return port ? [`http://localhost:${port}`] : HOSTS
}

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')

/**
 * O Ably conta pessoas ativas e exige um código para cada uma. Este é sempre o mesmo para a mesma
 * pessoa e não permite descobrir quem ela é sem o segredo do servidor.
 */
const pseudonym = (userId: string) =>
  createHmac('sha256', readEnv().BETTER_AUTH_SECRET)
    .update(`ably:${userId}`)
    .digest('base64url')
    .slice(0, 22)

/** Só recebe mensagens, e só deste canal: não publica, não vê presença nem histórico. */
export function createToken(channel: string, userId: string, now = Date.now()) {
  const [kid, secret] = readEnv().ABLY_API_KEY!.split(':') as [string, string]
  const iat = Math.floor(now / 1000)
  const body = [
    encode({ typ: 'JWT', alg: 'HS256', kid }),
    encode({
      iat,
      exp: iat + TOKEN_SECONDS,
      'x-ably-clientId': pseudonym(userId),
      'x-ably-capability': JSON.stringify({ [channel]: ['message-subscribe'] }),
    }),
  ].join('.')
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`
}

/** "Algo mudou": nem o quê, nem quem. O `id` faz o Ably descartar a repetição. */
export async function publishNotice(channel: string, id: string) {
  const key = Buffer.from(readEnv().ABLY_API_KEY!).toString('base64')
  let last: unknown
  for (const host of hosts()) {
    try {
      // O Ably exige que o servidor se declare, para não contar como uma pessoa.
      const url = `${host}/channels/${encodeURIComponent(channel)}/messages?clientType=server`
      const response = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Basic ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, name: 'changed' }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (response.ok) return
      // O código do Ably diz a causa: 40160, por exemplo, é chave sem permissão para publicar.
      const { error } = await response.json().catch(() => ({}))
      last = Object.assign(new Error('Ably'), { code: error?.code ?? response.status })
    } catch (error) {
      last = error
    }
  }
  throw last
}
