// Recebe avisos e mostra a tela "sem internet". Guarda só essa tela, com o estilo e a letra dela, e
// pedida sem cookies. Nenhuma outra página ou resposta: em um celular compartilhado, o cache mostraria
// dados de quem já saiu.

// Mudou a tela "sem internet"? Aumente o número: é o que faz os aparelhos guardarem a nova.
const CACHE = 'offline-1'
const OFFLINE = '/sem-internet'

async function keepOffline() {
  const response = await fetch(OFFLINE, { credentials: 'omit', cache: 'reload' })
  if (!response.ok) throw new Error('offline')
  const page = await response.text()
  const cache = await caches.open(CACHE)
  await cache.addAll(
    new Set(page.match(/\/_next\/static\/[^"\\\s]+\.(?:css|woff2)(?:\?[^"\\\s]*)?/g)),
  )
  // Sem os scripts do app: eles tentariam assumir uma página que não é a do endereço.
  const still = page
    .replace(/<script\b(?![^>]*\bdata-offline)[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<link\b[^>]*\bas="script"[^>]*>/g, '')
  // A CSP vai junto: só o código com o mesmo nonce roda.
  const headers = new Headers()
  for (const name of ['content-type', 'content-security-policy'])
    headers.set(name, response.headers.get(name) ?? '')
  await cache.put(OFFLINE, new Response(still, { headers }))
}

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(keepOffline())
})

self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name)
      // O pedido da página sai junto com o despertar do service worker, sem esperar por ele.
      await self.registration.navigationPreload?.enable()
      await self.clients.claim()
    })(),
  ),
)

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  if (request.mode === 'navigate')
    event.respondWith(
      (async () => {
        try {
          return (await event.preloadResponse) ?? (await fetch(request))
        } catch {
          return (await caches.match(OFFLINE)) ?? Response.error()
        }
      })(),
    )
  else if (request.destination === 'style' || request.destination === 'font')
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(request.url)) ?? Response.error()),
    )
})

const openPages = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true })
const orbitOf = (address) => /^\/orbitas\/[^/]+/.exec(new URL(address).pathname)?.[0]

// O Safari cancela a inscrição de quem recebe um aviso e não o mostra, mesmo com o app aberto.
const mustShow = /AppleWebKit\/605/.test(self.navigator.userAgent)

self.addEventListener('push', (event) => {
  if (!event.data) return
  const { title, body, url } = event.data.json()
  const address = new URL(url, self.location.origin)
  event.waitUntil(
    (async () => {
      // Com a própria órbita na tela, a conversa e os contadores já se atualizam. O lembrete, que leva
      // ao plano e não à conversa, só existe como aviso.
      const inApp = address.pathname.endsWith('/chat')
      const watching = (await openPages()).some(
        (page) => page.visibilityState === 'visible' && orbitOf(page.url) === orbitOf(address.href),
      )
      if (inApp && watching && !mustShow) return
      // Um aviso por tela de destino: o novo toma o lugar do anterior, sem tocar de novo.
      await self.registration.showNotification(title, {
        body,
        tag: address.pathname,
        icon: '/icon-192.png',
        data: address.pathname,
      })
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const address = new URL(event.notification.data, self.location.origin).href
  event.waitUntil(
    (async () => {
      const page = (await openPages())[0]
      try {
        await page.focus()
        await page.navigate(address)
      } catch {
        // Nenhuma tela aberta, ou uma que este service worker ainda não controla.
        await self.clients.openWindow(address)
      }
    })(),
  )
})
