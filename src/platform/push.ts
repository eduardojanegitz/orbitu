import { createECDH } from 'node:crypto'
import { generateRequestDetails } from 'web-push'
import { readEnv } from './env'

/** Sem a chave, o app funciona e não oferece avisos no aparelho. */
export const isPushOn = () => !!readEnv().VAPID_PRIVATE_KEY

/** Vai ao navegador, que só aceita avisos assinados pela chave privada correspondente. */
export function pushPublicKey() {
  const pair = createECDH('prime256v1')
  pair.setPrivateKey(Buffer.from(readEnv().VAPID_PRIVATE_KEY!, 'base64url'))
  return pair.getPublicKey('base64url')
}

// O endereço vem do navegador, e o nosso servidor faz um pedido a ele: só estes destinos valem.
const SERVICES = [
  /^fcm\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^([\w-]+\.)*push\.apple\.com$/,
  /^([\w-]+\.)*notify\.windows\.com$/,
]

export function isPushEndpoint(value: string) {
  if (!URL.canParse(value)) return false
  const url = new URL(value)
  const test = readEnv().PUSH_TEST_PORT
  if (test && url.origin === `http://localhost:${test}`) return true
  return (
    url.protocol === 'https:' &&
    !url.port &&
    !url.username &&
    !url.password &&
    SERVICES.some((service) => service.test(url.hostname))
  )
}

export type PushTarget = { endpoint: string; p256dh: string; auth: string }

const TIMEOUT_MS = 5000
const SIZE = 512

/** Espaços no fim não mudam o JSON, e todo aviso sai com o mesmo tamanho. */
function padded(payload: object) {
  const data = Buffer.from(JSON.stringify(payload))
  return Buffer.concat([data, Buffer.alloc(Math.max(0, SIZE - data.length), ' ')])
}

/** Aparelho desligado por mais tempo não recebe o aviso antigo. */
const KEEP_SECONDS = 24 * 60 * 60

/**
 * Cifrado para o aparelho: o serviço de push não lê o conteúdo. `topic` faz o aviso novo tomar o
 * lugar do que ainda não foi entregue. `gone`: a inscrição não existe mais. Um objeto é falha.
 */
export async function sendPush(target: PushTarget, payload: object, topic: string) {
  if (!isPushEndpoint(target.endpoint)) return 'gone'
  const { APP_URL, VAPID_PRIVATE_KEY } = readEnv()
  const { endpoint, p256dh, auth } = target
  try {
    const request = generateRequestDetails({ endpoint, keys: { p256dh, auth } }, padded(payload), {
      TTL: KEEP_SECONDS,
      topic,
      vapidDetails: {
        // Contato exigido pelo protocolo. Fora do local, é o endereço do app.
        subject: APP_URL.startsWith('https://') ? APP_URL : 'https://example.com',
        publicKey: pushPublicKey(),
        privateKey: VAPID_PRIVATE_KEY!,
      },
    })
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: request.headers as Record<string, string>,
      body: new Uint8Array(request.body!),
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (response.ok) return 'sent'
    return [404, 410].includes(response.status) ? 'gone' : { code: String(response.status) }
  } catch (error) {
    // A mensagem pode trazer o endereço do aparelho: só o tipo do erro passa daqui.
    return { code: error instanceof Error ? error.name : 'desconhecido' }
  }
}
