// Só recebe avisos. Não guarda páginas nem respostas: em um celular compartilhado, o cache
// mostraria dados de quem já saiu.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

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
