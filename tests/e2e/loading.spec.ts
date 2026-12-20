import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, watchErrors } from './checks'
import { ip, link, makePair, register } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

/** Segura a troca de tela até o teste soltar, como em uma rede lenta. O adiantado passa. */
async function hold(page: Page) {
  let release = () => {}
  const gate = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/*', async (route) => {
    const headers = route.request().headers()
    if (headers.rsc && !headers['next-router-prefetch']) await gate
    await route.fallback()
  })
  return async () => {
    release()
    await page.unroute('**/*')
  }
}

const skeleton = (page: Page) => page.getByRole('status', { name: 'Carregando' })

test('o contorno da tela aparece logo depois do toque', async ({ page, browser }, info) => {
  test.setTimeout(90_000)
  const { orbit } = await makePair(page, browser)
  const errors = watchErrors(page)
  const root = `/orbitas/${orbit}`
  const steps = [
    [root, `nav a[href="${root}/descobrir"]`, 'Série de teste'],
    [root, `nav a[href="${root}/nossos"]`, 'Nossos matches'],
    [root, `nav a[href="${root}/chat"]`, 'Conversa'],
    [root, `nav a[href="/voce"]`, 'Você'],
    [`${root}/nossos`, `a[href="${root}/descobrir"].btn`, 'Série de teste'],
    ['/voce', 'a[href="/voce/planeta"]', 'Seu planeta'],
    ['/voce', 'a[href="/treino"]', ''],
  ] as const
  for (const [index, [from, target, title]] of steps.entries()) {
    await page.goto(from)
    // O contorno vem adiantado, e só então não depende da rede.
    await page.waitForLoadState('networkidle')
    const release = await hold(page)
    await page.locator(target).first().click()
    await expect(skeleton(page)).toBeVisible({ timeout: 1000 })
    await expectAccessible(page)
    if (process.env.SHOTS)
      for (const theme of ['day', 'night']) {
        await page.evaluate((name) => (document.documentElement.dataset.theme = name), theme)
        const path = `${process.env.SHOTS}/${info.project.name}-${index}-${theme}.png`
        await page.screenshot({ path })
      }
    await release()
    await expect(skeleton(page)).toHaveCount(0)
    if (title) await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  }
  expect(errors).toEqual([])
})

test('a lista de órbitas e os filtros também respondem na hora', async ({ page, browser }) => {
  const { orbit } = await makePair(page, browser)
  await page.goto('/orbitas')
  await page.waitForLoadState('networkidle')
  let release = await hold(page)
  await page.locator(`main a[href="/orbitas/${orbit}"]`).click()
  await expect(page.locator('.link-pending[data-pending]')).toBeVisible({ timeout: 1000 })
  await release()
  await expect(page.getByRole('heading', { name: 'Você e Lia' })).toBeVisible()

  await page.goto(`/orbitas/${orbit}/descobrir`)
  await page.waitForLoadState('networkidle')
  release = await hold(page)
  const season = page.getByLabel('Temporada')
  await season.selectOption('1')
  // A escolha vale na tela antes de a lista chegar.
  await expect(season).toHaveAttribute('aria-busy', 'true')
  await expect(season).toHaveValue('1')
  await release()
  await expect(page).toHaveURL(/temporada=1$/)
  await expect(season).not.toHaveAttribute('aria-busy')
  await expect(season).toHaveValue('1')
})

test('o contorno não esconde a porta: sem sessão redireciona, de outra pessoa é 404', async ({
  page,
  request,
}) => {
  for (const path of [
    '/orbitas',
    '/voce/seguranca',
    '/treino',
    `/orbitas/${crypto.randomUUID()}`,
  ]) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect([path, response.status(), response.headers().location]).toEqual([path, 307, '/entrar'])
  }
  await register(page)
  const closed = await page.goto(`/orbitas/${crypto.randomUUID()}/nossos`)
  expect(closed!.status()).toBe(404)
  await expect(link(page, 'Ir para o início')).toBeVisible()
})
