import { expect, type BrowserContext, type Page } from '@playwright/test'
import { FAKE_PORT } from '../support/fake-ably'

export const toggle = (page: Page, name: string) => page.getByRole('switch', { name })

/**
 * O Chromium dos testes não fala com o serviço de push do Google. Só a inscrição é trocada, por uma
 * do serviço falso; o pedido de permissão, o service worker e o nosso servidor são os de verdade.
 */
export async function fakeSubscription(context: BrowserContext) {
  await context.grantPermissions(['notifications'])
  const name = crypto.randomUUID()
  await context.addInitScript((endpoint) => {
    const KEY = 'teste-inscricao'
    // O Chromium sem janela responde "denied" mesmo com a permissão dada.
    const permission = () => sessionStorage.getItem('teste-permissao') ?? 'granted'
    Object.defineProperty(Notification, 'permission', { get: permission })
    Notification.requestPermission = async () => permission() as NotificationPermission
    const made = () => {
      const saved = localStorage.getItem(KEY)
      if (!saved) return null
      return {
        endpoint,
        toJSON: () => JSON.parse(saved),
        unsubscribe: async () => (localStorage.removeItem(KEY), true),
      }
    }
    Object.assign(PushManager.prototype, {
      getSubscription: async () => made(),
      subscribe: async () => {
        const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
          'deriveBits',
        ])
        const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))
        const encode = (bytes: Uint8Array) =>
          btoa(String.fromCharCode(...bytes))
            .replaceAll('+', '-')
            .replaceAll('/', '_')
            .replace(/=+$/, '')
        const keys = {
          p256dh: encode(raw),
          auth: encode(crypto.getRandomValues(new Uint8Array(16))),
        }
        localStorage.setItem(KEY, JSON.stringify({ endpoint, keys }))
        return made()
      },
    })
  }, `http://localhost:${FAKE_PORT}/push/${name}`)
  return async () => (await fetch(`http://localhost:${FAKE_PORT}/test/${name}/pushes`)).json()
}

export const say = async (page: Page, orbit: string, text: string) =>
  expect(
    (
      await page.evaluate(
        async ([path, body]) =>
          (
            await fetch(path, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body,
            })
          ).status,
        [
          `/api/orbits/${orbit}/messages`,
          JSON.stringify({ clientId: crypto.randomUUID(), text }),
        ] as const,
      )
    ).toString(),
  ).toBe('200')
