import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, watchErrors } from './checks'
import { fakeSubscription, toggle } from './device'
import { button, createOrbit, heading, ip, link, makePair, register } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const NEEDS_WORKER = 'O service worker fica desligado fora do Chromium; a prova é em aparelho.'

const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS)
    await page.screenshot({
      path: `${process.env.SHOTS}/${test.info().project.name}-${name}.png`,
      fullPage: true,
    })
}

test('pede na tela do convite, escolhe categorias e deixa o aparelho limpo ao sair', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', NEEDS_WORKER)
  const errors = watchErrors(page)
  await fakeSubscription(page.context())
  await register(page)
  // Nada é pedido antes do toque.
  await createOrbit(page)
  const notify = toggle(page, 'Avisar quando aceitarem')
  await expect(notify).toBeEnabled()
  await expect(notify).not.toBeChecked()
  await expectAccessible(page)
  await notify.click()
  await expect(notify).toBeChecked()
  await shot(page, 'convite')

  await page.goto('/voce')
  await link(page, /^Notificações/).click()
  await expect(heading(page, 'Notificações')).toBeVisible()
  await expect(toggle(page, 'Receber avisos aqui')).toBeChecked()
  await expectAccessible(page)
  await shot(page, 'notificacoes')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expectAccessible(page)
  await shot(page, 'notificacoes-escuro')

  // Pelo teclado, e continua assim ao recarregar.
  const saved = page.waitForResponse((r) => r.url().endsWith('/preferences'))
  await toggle(page, 'Novo match').press('Space')
  await saved
  await page.reload()
  await expect(toggle(page, 'Novo match')).not.toBeChecked()
  await expect(toggle(page, 'Mensagens, planos e convites')).toBeChecked()

  await expect(toggle(page, 'Lembretes de planos')).toBeChecked()

  await toggle(page, 'Receber avisos aqui').click()
  await expect(toggle(page, 'Receber avisos aqui')).not.toBeChecked()
  await page.reload()
  await expect(toggle(page, 'Receber avisos aqui')).toBeEnabled()
  await expect(toggle(page, 'Receber avisos aqui')).not.toBeChecked()
  await toggle(page, 'Receber avisos aqui').click()
  await expect(toggle(page, 'Receber avisos aqui')).toBeChecked()

  await page.goto('/voce')
  await button(page, 'Sair da conta').click()
  await expect(page).not.toHaveURL(/voce/)
  expect(await page.evaluate(() => localStorage.getItem('teste-inscricao'))).toBeNull()
  expect(errors).toEqual([])
})

test('explica quando o navegador bloqueia ou o iPhone precisa instalar', async ({
  page,
  browser,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', NEEDS_WORKER)
  await fakeSubscription(page.context())
  await register(page)
  await page.goto('/voce/notificacoes')
  await page.evaluate(() => sessionStorage.setItem('teste-permissao', 'denied'))
  await page.reload()
  await expect(page.getByText(/estão bloqueados neste navegador/)).toBeVisible()
  await expect(toggle(page, 'Receber avisos aqui')).toBeDisabled()
  await expect(toggle(page, 'Novo match')).toBeEnabled()

  const iphone = await browser.newContext({
    storageState: await page.context().storageState(),
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15',
  })
  await iphone.addInitScript(() => {
    delete (window as { PushManager?: unknown }).PushManager
  })
  const phone = await iphone.newPage()
  await phone.goto('/voce/notificacoes')
  await expect(phone.getByText(/Adicionar à Tela de Início/)).toBeVisible()
  await expectAccessible(phone)
  await shot(phone, 'iphone')
})

test('o match novo aparece no contador de Nossos e some ao abrir', async ({
  page: teo,
  browser,
}) => {
  test.slow()
  const { guest: lia, orbit } = await makePair(teo, browser)
  const deck = await lia.request.get(`/api/orbits/${orbit}/deck`)
  const { cards } = (await deck.json()) as { cards: { id: string }[] }
  const like = (who: Page) =>
    who.evaluate(
      async ([path, body]) =>
        void (await fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        })),
      [
        `/api/orbits/${orbit}/votes`,
        JSON.stringify({ itemId: cards[0]!.id, value: 'LIKE' }),
      ] as const,
    )
  await teo.goto(`/orbitas/${orbit}/chat`)
  await expect(heading(teo, 'Conversa')).toBeVisible()
  await like(teo)
  await like(lia)
  const nav = teo.getByRole('navigation', { name: 'Áreas do app' })
  const ours = nav.getByRole('link', { name: /^Nossos.*1 match novo$/ })
  await expect(ours).toBeVisible()
  await shot(teo, 'contador')
  const seen = teo.waitForResponse((r) => r.url().endsWith('/seen'))
  await ours.click()
  await expect(teo).toHaveURL(/nossos$/)
  await seen
  await teo.goto('/orbitas')
  await expect(teo.getByText(/match novo/)).toHaveCount(0)
  await lia.goto('/orbitas')
  await expect(lia.getByText('1 match novo')).toBeVisible()
})

// O que ele guarda está em install.spec.ts.
test('o app pode ser instalado', async ({ page }) => {
  await page.goto('/')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  const manifest = await (await page.request.get(href!)).json()
  expect(manifest).toMatchObject({ name: 'Orbitu', display: 'standalone', start_url: '/orbitas' })
  for (const { src } of manifest.icons) {
    const icon = await page.request.get(src)
    expect([icon.status(), icon.headers()['content-type']]).toEqual([200, 'image/png'])
  }
  const worker = await page.request.get('/sw.js')
  expect(worker.headers()['content-type']).toContain('javascript')
})
