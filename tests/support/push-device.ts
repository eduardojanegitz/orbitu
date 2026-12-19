import { createECDH, randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'

// A mesma biblioteca que cifra, pelo lado do aparelho. Vem junto com o web-push, sem tipos.
const ece = createRequire(createRequire(import.meta.url).resolve('web-push'))('http_ece') as {
  decrypt: (data: Buffer, options: object) => Buffer
}

/** Chave só de testes. */
export const TEST_VAPID_KEY = Buffer.alloc(32, 7).toString('base64url')

/** Um aparelho: cria as chaves como o navegador faria e abre o que chega. */
export function makeDevice(port: number, name: string = crypto.randomUUID()) {
  const keys = createECDH('prime256v1')
  const p256dh = keys.generateKeys('base64url')
  const auth = randomBytes(16).toString('base64url')
  return {
    name,
    body: { endpoint: `http://localhost:${port}/push/${name}`, p256dh, auth },
    open: (data: Buffer) =>
      JSON.parse(
        ece.decrypt(data, { version: 'aes128gcm', privateKey: keys, authSecret: auth }).toString(),
      ) as Record<string, string>,
  }
}
