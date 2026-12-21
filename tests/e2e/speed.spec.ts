import { expect, test, type Locator, type Page } from '@playwright/test'
import { grantRole } from '../support/staff'
import { button, ip, link, makePair, register } from './journey'
import { enterPanel, turnOnTwoFactor } from './panel'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

/** Meta da Fase 04: depois de um toque, algo muda na tela em até 200 ms, mesmo em celular lento. */
const BUDGET = 200
/** Celular lento: processador 4 vezes mais lento e 150 ms a mais em cada ida e volta da rede. */
async function slowPhone(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  })
}

type Ready = { path?: string; selector: string }
/** Na mudança de tela, o sinal é o esqueleto ou o giro no link; nas ações, qualquer mudança. */
const MOVING = '.page-skeleton, .link-pending[data-pending]'

/**
 * Mede do toque até o primeiro quadro desenhado com o sinal, e até a tela pronta. O tempo é do
 * próprio navegador, não do teste, que confere a página só de tempos em tempos.
 */
async function measure(
  page: Page,
  target: Locator,
  ready: Ready,
  inPlace = false,
  act: () => Promise<unknown> = () => target.click(),
) {
  await target.waitFor()
  await page.evaluate(
    ([moving, path, selector, inPlace]) => {
      const w = window as unknown as { timing: Record<string, number> }
      const timing: Record<string, number> = {}
      w.timing = timing
      const isReady = () =>
        (!path || new RegExp(path).test(location.pathname)) &&
        !document.querySelector('.page-skeleton') &&
        document.querySelector(selector!)
      const frame = (name: string) =>
        requestAnimationFrame(() => (timing[name] ??= performance.now() - timing.start!))
      const watch = new MutationObserver((changes) => {
        if (timing.start === undefined) return
        const moved = inPlace
          ? changes.some(({ target }) => document.querySelector('main')?.contains(target))
          : document.querySelector(moving!) || isReady()
        if (moved && timing.signal === undefined) frame('signal')
        if (isReady() && timing.ready === undefined) {
          frame('ready')
          watch.disconnect()
        }
      })
      watch.observe(document.body, { subtree: true, childList: true, attributes: true })
      // Toque ou escolha numa lista: o que vier primeiro marca o começo.
      const start = () => (timing.start ??= performance.now())
      addEventListener('pointerdown', start, { capture: true, once: true })
      addEventListener('change', start, { capture: true, once: true })
    },
    [MOVING, ready.path ?? '', ready.selector, inPlace] as const,
  )
  await act()
  const timing = () =>
    page.evaluate(() => (window as unknown as { timing: Record<string, number> }).timing)
  await expect.poll(async () => (await timing()).ready, { timeout: 30_000 }).toBeDefined()
  const { signal, ready: done } = await timing()
  return { signal: Math.round(signal!), ready: Math.round(done!) }
}

test('em celular lento, todo toque responde na tela em até 200 ms', async ({
  page,
  browser,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a meta é do celular')
  test.slow()
  const { guest, orbit } = await makePair(page, browser)
  const at = `/orbitas/${orbit}`
  // Quatro matches: a roleta gira e o céu tem estrelas.
  const ids = (
    (await (await page.request.get(`/api/orbits/${orbit}/deck`)).json()) as {
      cards: { id: string }[]
    }
  ).cards.map(({ id }) => id)
  for (const who of [page, guest])
    for (const itemId of ids.slice(0, 4))
      expect(
        await who.evaluate(
          async ([path, itemId]) =>
            (
              await fetch(path!, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ itemId, value: 'LIKE' }),
              })
            ).status,
          [`/api/orbits/${orbit}/votes`, itemId],
        ),
      ).toBe(200)
  // Um universo da órbita com um item, para o seletor e a tela de universos (Fase 05).
  await guest.evaluate(async (orbit) => {
    const call = async (path: string, body: object) =>
      (
        await fetch(`/api/orbits/${orbit}/${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
      ).json()
    const { id } = await call('universes', { name: 'Passeios', description: '', cover: 'map' })
    await call('universes/items', { universeId: id, title: 'Praia', description: '' })
  }, orbit)
  await guest.context().close()
  await page.goto('/orbitas')
  await slowPhone(page)

  // O nome da aba pode levar um aviso, como "Nossos 4 matches novos".
  const nav = (name: string) =>
    page
      .getByRole('navigation', { name: 'Áreas do app' })
      .getByRole('link', { name: new RegExp(`^${name}`) })
  const results: [string, { signal: number; ready: number }][] = []
  const step = async (
    name: string,
    target: Locator,
    ready: Ready,
    inPlace = false,
    act?: () => Promise<unknown>,
  ) => results.push([name, await measure(page, target, ready, inPlace, act)])

  await step('abrir a órbita', page.locator(`a[href="${at}"]`), {
    path: `${at}$`,
    selector: 'main h1',
  })
  await step('ir a Descobrir', nav('Descobrir'), {
    path: '/descobrir$',
    selector: 'main button',
  })
  await step('votar', button(page, 'Curtir'), { selector: 'main' }, true)
  await step('ir a Nossos', nav('Nossos'), { path: '/nossos$', selector: 'main h1' })
  await step('abrir o céu', link(page, 'Céu'), { path: '/nossos/ceu$', selector: '.sky-star' })
  await step('voltar à lista', link(page, 'Lista'), { path: '/nossos$', selector: 'main h1' })
  await step('abrir a roleta', page.locator(`a[href="${at}/nossos/surpresa"]`), {
    path: '/surpresa$',
    selector: 'main button',
  })
  await step('girar', button(page, /^(Girar|Ver qual é)/), { selector: 'main article' }, true)
  await step('ir a Você', nav('Você'), { path: '/voce$', selector: 'main h1' })
  await step('abrir o planeta', page.locator('a[href="/voce/planeta"]'), {
    path: '/voce/planeta$',
    selector: 'main svg',
  })

  // Fase 05: universos da órbita e o seletor de universo.
  // O planeta fica fora da órbita: volta a Descobrir sem medir.
  await page.goto(`${at}/descobrir`)
  await step('abrir os universos', link(page, 'Universos da órbita'), {
    path: '/universos$',
    selector: '.universe-tile',
  })
  await step('abrir um universo', page.locator('.universe-tile').first(), {
    path: '/universos/[^/]+$',
    selector: 'main h1',
  })
  await page.getByLabel('Nome do item').fill('Museu')
  await step('adicionar um item', button(page, 'Adicionar item'), { selector: 'main' }, true)
  await step('voltar a Descobrir', nav('Descobrir'), {
    path: '/descobrir$',
    selector: 'main button',
  })
  const picker = page.getByLabel('Universo', { exact: true })
  await step(
    'trocar de universo',
    picker,
    { path: '/descobrir$', selector: 'main .universe-cover' },
    false,
    () => picker.selectOption({ label: 'Passeios' }),
  )

  console.table(Object.fromEntries(results))
  for (const [name, { signal }] of results)
    expect(signal, `${name}: primeiro sinal`).toBeLessThanOrEqual(BUDGET)
})

/** O painel é usado no computador: o tempo fica registrado, sem meta (ADR 0041). */
test('o painel em celular lento: só medido', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'mesma régua do app')
  test.slow()
  const email = await register(page, { name: 'Equipe' })
  const uri = await turnOnTwoFactor(page)
  for (const role of ['OPERATIONS', 'EDITOR', 'MODERATION', 'ADMINISTRATION'])
    await grantRole(email, role)
  await enterPanel(page, uri)
  await slowPhone(page)
  const section = (name: string) =>
    page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('link', { name })
  const results: [string, { signal: number; ready: number }][] = []
  for (const [name, path] of [
    ['Denúncias', 'denuncias'],
    ['Contas', 'contas'],
    ['Catálogo', 'catalogo'],
    ['Métricas', 'metricas'],
    ['Saúde', 'saude'],
    ['Registro', 'registro'],
  ] as const)
    results.push([
      name,
      await measure(page, section(name), { path: `/admin/${path}$`, selector: 'main h1' }),
    ])
  console.table(Object.fromEntries(results))
})
