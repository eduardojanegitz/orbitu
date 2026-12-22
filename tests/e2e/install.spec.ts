import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, watchErrors } from './checks'
import { button, heading, ip, link, makePair, register } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS)
    await page.screenshot({
      path: `${process.env.SHOTS}/${test.info().project.name}-${name}.png`,
      fullPage: true,
    })
}

/** O service worker já guardou a tela "sem internet" e responde por esta página. */
const ready = (page: Page) =>
  page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller)
      await new Promise((done) => (navigator.serviceWorker.oncontrollerchange = done))
  })

const stored = (page: Page) =>
  page.evaluate(async () => {
    const urls: string[] = []
    for (const name of await caches.keys())
      for (const { url } of await (await caches.open(name)).keys()) urls.push(new URL(url).pathname)
    return {
      urls: urls.sort(),
      local: { ...localStorage } as Record<string, string>,
      session: Object.keys(sessionStorage),
      databases: (await indexedDB.databases()).map(({ name }) => name),
    }
  })

test('sem internet, o app explica, e volta sozinho para a mesma página', async ({ page }) => {
  await register(page)
  await page.goto('/orbitas')
  await ready(page)
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme })
    await page.context().setOffline(true)
    // Tocar em um link também leva à explicação, e não a uma tela parada.
    if (theme === 'light') await link(page, 'Tenho um código').click()
    else await page.goto('/orbitas/codigo')
    await expect(heading(page, 'Sem internet')).toBeVisible()
    await expect(page).toHaveURL(/\/orbitas\/codigo$/)
    await expect(page.locator('html')).toHaveAttribute(
      'data-theme',
      theme === 'light' ? 'day' : 'night',
    )
    // Com o estilo e a letra do app.
    const look = await page.evaluate(async () => {
      await document.fonts.ready
      const style = getComputedStyle(document.querySelector('h1')!)
      return { width: style.fontWeight, sheets: document.styleSheets.length }
    })
    expect(look.sheets).toBeGreaterThan(0)
    await expectAccessible(page)
    await shot(page, `sem-internet-${theme}`)
    await link(page, 'Tentar agora').click()
    await expect(heading(page, 'Sem internet')).toBeVisible()
    await page.context().setOffline(false)
    await expect(heading(page, 'Sem internet')).toHaveCount(0, { timeout: 15_000 })
    await expect(page).toHaveURL(/\/orbitas\/codigo$/)
    await page.goto('/orbitas')
  }
})

test('o aparelho guarda só a tela sem internet, durante o uso e depois de sair', async ({
  page: teo,
  browser,
}) => {
  test.slow()
  const { orbit } = await makePair(teo, browser)
  await teo.goto('/orbitas')
  await ready(teo)
  for (const path of ['descobrir', 'votos', 'nossos', 'chat', 'universos'])
    await teo.goto(`/orbitas/${orbit}/${path}`)
  const onlyOffline = async () => {
    const { urls, local, session, databases } = await stored(teo)
    expect(urls).toContain('/sem-internet')
    expect(
      urls.filter((url) => !/^\/(sem-internet|_next\/static\/.+\.(css|woff2))$/.test(url)),
    ).toEqual([])
    expect({ session, databases }).toEqual({ session: [], databases: [] })
    // O Ably anota só qual tipo de conexão funcionou nesta rede.
    const { 'ably-transport-preference': transport, ...others } = local
    expect(others).toEqual({})
    if (transport)
      expect(JSON.parse(transport)).toEqual({
        value: expect.stringMatching(/^(web_socket|xhr_polling)$/),
      })
    const page = await teo.evaluate(async () => (await caches.match('/sem-internet'))!.text())
    expect(page).toContain('Sem internet')
    expect(page).not.toMatch(/T[ée]o|@example|\/orbitas/)
  }
  await onlyOffline()
  await teo.goto('/voce')
  await button(teo, 'Sair da conta').click()
  await expect(teo).not.toHaveURL(/voce/)
  await onlyOffline()
  // Sem conexão e sem sessão, o endereço antigo também só mostra a explicação.
  await teo.context().setOffline(true)
  await teo.goto(`/orbitas/${orbit}/chat`)
  await expect(heading(teo, 'Sem internet')).toBeVisible()
})

test('o convite usa o pedido do navegador, e quem dispensa não o vê de novo', async ({
  page: teo,
  browser,
}, info) => {
  test.slow()
  const errors = watchErrors(teo)
  await makePair(teo, browser)
  // O pedido do navegador só existe fora dos testes: um dublê conta as vezes.
  await teo.addInitScript(() =>
    addEventListener('load', () =>
      dispatchEvent(
        Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
          prompt: async () => void document.body.setAttribute('data-asked', ''),
          userChoice: Promise.resolve({ outcome: 'accepted' }),
        }),
      ),
    ),
  )
  const invite = teo.getByRole('region', { name: 'Instalar o app' })
  await teo.goto('/orbitas')
  if (info.project.name === 'desktop') {
    await expect(heading(teo, 'Suas órbitas')).toBeVisible()
    await expect(invite).toHaveCount(0)
  } else {
    await expect(invite).toBeVisible()
    await expectAccessible(teo)
    await shot(teo, 'convite-instalar')
    await invite.getByRole('button', { name: 'Agora não' }).click()
    await expect(invite).toHaveCount(0)
    await teo.reload()
    await expect(heading(teo, 'Suas órbitas')).toBeVisible()
    await expect(invite).toHaveCount(0)
  }
  // Em Você, o caminho continua lá, no celular e no computador.
  await teo.goto('/voce')
  await teo.getByRole('link', { name: /^Instalar o app/ }).click()
  await button(teo, 'Instalar').click()
  await expect(teo.locator('body')).toHaveAttribute('data-asked', '')
  await expect(teo.getByText('Procure o Orbitu na tela inicial')).toBeVisible()
  expect(errors).toEqual([])
})

test('no iPhone, mostra o passo a passo', async ({ browser }) => {
  const context = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const page = await context.newPage()
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() })
  await register(page)
  await page.goto('/voce/instalar')
  await expect(page.getByRole('listitem').first()).toContainText('Toque em Compartilhar')
  await expectAccessible(page)
  await shot(page, 'iphone')
  await context.close()
})

test('versão nova: avisa ao voltar para o app, sem recarregar sozinho', async ({ page }) => {
  await register(page)
  await page.goto('/orbitas')
  const comeBack = () =>
    page.evaluate(() => void document.dispatchEvent(new Event('visibilitychange')))
  const asked = page.waitForResponse('**/api/version')
  await comeBack()
  await asked
  await expect(page.getByText('O Orbitu tem uma versão nova.')).toHaveCount(0)
  await page.route('**/api/version', (route) => route.fulfill({ json: { version: 'outra' } }))
  await page.reload()
  await page.evaluate(() => void ((window as unknown as { same: boolean }).same = true))
  await comeBack()
  await expect(page.getByText('O Orbitu tem uma versão nova.')).toBeVisible()
  await expectAccessible(page)
  await shot(page, 'versao')
  expect(await page.evaluate(() => 'same' in window)).toBe(true)
  await button(page, 'Atualizar').click()
  await page.waitForFunction(() => !('same' in window))
})
