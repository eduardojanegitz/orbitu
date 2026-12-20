import { expect, test, type Worker } from '@playwright/test'
import { fakeSubscription, say, toggle } from './device'
import { ip, makePair } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

type Pretend = { shown: Map<string, object> }

const pretendToShow = (worker: Worker) =>
  worker.evaluate(() => {
    const scope = self as unknown as Pretend & { registration: ServiceWorkerRegistration }
    const shown = (scope.shown = new Map())
    scope.registration.showNotification = async (title, { body, tag, data } = {}) =>
      void shown.set(tag!, { title, body, tag, data })
    // Exige um toque de verdade em um aviso do sistema.
    const client = (self as unknown as { WindowClient: { prototype: { focus: unknown } } })
      .WindowClient.prototype
    client.focus = async () => {}
  })

test('a mensagem chega ao aparelho, e o service worker mostra só o texto genérico', async ({
  page: teo,
  browser,
}) => {
  test.slow()
  const pushes = await fakeSubscription(teo.context())
  const { guest: lia, orbit } = await makePair(teo, browser)
  await teo.goto('/voce/notificacoes')
  await toggle(teo, 'Receber avisos aqui').click()
  await expect(toggle(teo, 'Receber avisos aqui')).toBeChecked()
  await say(lia, orbit, 'segredo da conversa')
  await expect.poll(pushes).toBe(1)

  // O evento de push é real; só a entrega do Google é imitada.
  const cdp = await teo.context().newCDPSession(teo)
  const registered = new Promise<string>((resolve) =>
    cdp.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => {
      if (registrations[0]) resolve(registrations[0].registrationId)
    }),
  )
  await cdp.send('ServiceWorker.enable')
  const registrationId = await registered
  const url = `/orbitas/${orbit}/chat`
  const deliver = () =>
    cdp.send('ServiceWorker.deliverPushMessage', {
      origin: new URL(teo.url()).origin,
      registrationId,
      data: JSON.stringify({ title: 'Orbitu', body: 'Tem novidade em uma das suas órbitas.', url }),
    })
  // O Chromium reduzido dos testes não desenha avisos: o dublê anota o que seria mostrado.
  const worker = teo.context().serviceWorkers()[0]!
  await pretendToShow(worker)
  const shown = () => worker.evaluate(() => [...(self as unknown as Pretend).shown.values()])
  await deliver()
  await deliver()
  // Dois avisos da mesma órbita viram um.
  await expect
    .poll(shown)
    .toEqual([
      { title: 'Orbitu', body: 'Tem novidade em uma das suas órbitas.', tag: url, data: url },
    ])

  // Tocar no aviso leva à conversa.
  await worker.evaluate((data) => {
    const event = Object.assign(new Event('notificationclick'), {
      notification: { data, close: () => (self as unknown as Pretend).shown.clear() },
      waitUntil: () => {},
    })
    self.dispatchEvent(event)
  }, url)
  await expect(teo).toHaveURL(new RegExp(`${url}$`))
  // Sem a cópia oculta que existe enquanto a página se encaixa.
  await expect(teo.getByText('segredo da conversa').filter({ visible: true })).toBeVisible()
  expect(await shown()).toEqual([])

  // Com a própria órbita na tela, não interrompe.
  await deliver()
  await teo.waitForTimeout(500)
  expect(await shown()).toEqual([])
})
