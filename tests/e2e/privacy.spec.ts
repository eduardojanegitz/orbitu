import { readdirSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { button, ip, link, makePair } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

type Value = 'LIKE' | 'DISLIKE' | 'MAYBE'

const find = (file: string) =>
  readdirSync('src/app', { recursive: true, encoding: 'utf8' })
    .map((path) => path.replaceAll('\\', '/'))
    .filter((path) => path.endsWith(`/${file}`))
    .map((path) => `/${path.slice(0, -file.length - 1)}`.replace(/\/\([^)]+\)/g, ''))

/** Toda tela e toda leitura da API que a pessoa alcança. Tela nova entra sozinha. */
const places = (orbit: string) =>
  [
    // A caixa de e-mails de desenvolvimento muda com os outros testes.
    ...find('page.tsx').filter((path) => !path.startsWith('/dev/')),
    '/orbitas/[id]/descobrir?temporada=1',
    '/orbitas/[id]/votos?temporada=1',
    '/api/orbits/[id]/deck',
    '/api/orbits/[id]/deck?season=2',
    '/api/account/export',
    '/api/auth/get-session',
  ].map((path) => path.replace('[id]', orbit))

/** Tudo o que sai do servidor para a pessoa, com cabeçalhos. Fica de fora só o que muda sempre. */
async function observe(page: Page, orbit: string) {
  const seen: Record<string, string> = {}
  for (const path of places(orbit)) {
    const response = await page.request.get(path)
    const headers = response.headers()
    expect(headers['cache-control'], path).toMatch(/no-store/)
    for (const name of ['date', 'set-cookie', 'keep-alive']) delete headers[name]
    const nonce = /nonce-([^']+)/.exec(headers['content-security-policy'] ?? '')?.[1]
    const all = `${response.status()} ${JSON.stringify(headers)}\n${await response.text()}`
    seen[path] = (nonce ? all.replaceAll(nonce, 'NONCE') : all).replace(
      /"(exportedAt|updatedAt|expiresAt)": ?"[^"]+"/g,
      '"$1":"T"',
    )
  }
  return seen
}

test('nada do que uma pessoa vota chega à outra, em tela, API, cabeçalho ou arquivo', async ({
  page: teo,
  browser,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'as respostas não dependem do tamanho da tela')
  test.slow()
  const { guest: lia, orbit } = await makePair(teo, browser)
  const deck = (await (await lia.request.get(`/api/orbits/${orbit}/deck`)).json()) as {
    cards: { id: string; title: string }[]
  }
  const ids = deck.cards.map(({ id }) => id)
  const vote = async (who: Page, item: number, value: Value, endMatch = false) => {
    const { status, data } = await who.evaluate(
      async ([orbit, itemId, value, endMatch]) => {
        const response = await fetch(`/api/orbits/${orbit}/votes`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ itemId, value, endMatch }),
        })
        return { status: response.status, data: await response.json() }
      },
      [orbit, ids[item]!, value, endMatch] as const,
    )
    expect(status).toBe(200)
    return data.match as null | { id: string }
  }
  // Lia já votou em parte: o que Téo fizer nesses itens também não pode aparecer.
  await vote(lia, 0, 'DISLIKE')
  await vote(lia, 1, 'MAYBE')

  const before = await observe(lia, orbit)
  expect(Object.keys(before).length).toBeGreaterThan(25)
  expect(await observe(lia, orbit), 'sem ação nenhuma, nada muda').toEqual(before)

  const secrets: [string, () => Promise<unknown>][] = [
    [
      'vota em itens que Lia não viu',
      () => Promise.all([2, 3].map((i) => vote(teo, i, 'DISLIKE'))),
    ],
    ['muda de ideia', () => vote(teo, 2, 'MAYBE')],
    [
      'curte o que Lia recusou e o que deixou em Talvez',
      async () => {
        await vote(teo, 0, 'LIKE')
        await vote(teo, 1, 'LIKE')
      },
    ],
    ['curte o que Lia não viu', () => vote(teo, 4, 'LIKE')],
    ['desiste da curtida', () => vote(teo, 4, 'MAYBE')],
    ['termina o baralho', () => Promise.all([5, 6].map((i) => vote(teo, i, 'DISLIKE')))],
    ['relê tudo', () => observe(teo, orbit)],
  ]
  for (const [name, act] of secrets) {
    await act()
    expect(await observe(lia, orbit), `Téo ${name}`).toEqual(before)
  }

  // A prova enxerga o que é dos dois: o match muda a lista e o arquivo exportado.
  expect(await vote(lia, 3, 'LIKE')).toBeNull()
  const beforeMatch = await observe(lia, orbit)
  expect(await vote(teo, 3, 'LIKE')).not.toBeNull()
  const matched = await observe(lia, orbit)
  const changed = Object.keys(matched).filter((path) => matched[path] !== beforeMatch[path])
  expect(changed).toContain(`/orbitas/${orbit}/nossos`)
  expect(changed).toContain('/api/account/export')

  // Desfeito por Talvez ou por Não curtir, Lia recebe exatamente o mesmo.
  await vote(teo, 3, 'MAYBE', true)
  const ended = await observe(lia, orbit)
  await vote(teo, 3, 'DISLIKE')
  expect(await observe(lia, orbit)).toEqual(ended)
})

test('depois de sair, voltar não mostra votos no aparelho', async ({ page, browser }) => {
  test.slow()
  const { orbit } = await makePair(page, browser)
  await page.goto(`/orbitas/${orbit}/descobrir?temporada=2`)
  const title = await page.locator('[data-position="0"] h2').innerText()
  const saved = page.waitForResponse((r) => r.url().endsWith('/votes'))
  await button(page, 'Talvez').click()
  await saved
  await link(page, 'Meus votos').click()
  await expect(page).toHaveURL(/votos$/)
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
  await link(page, 'Você').click()
  await button(page, 'Sair da conta').click()
  await expect(page).not.toHaveURL(/voce/)
  for (let step = 0; step < 3; step++) {
    await page.goBack()
    await page.waitForLoadState()
    await expect(page.getByText(title)).toHaveCount(0)
  }
})

test('o toque dado antes de a tela ficar pronta vale uma vez', async ({ page, browser }) => {
  test.slow()
  const { guest, orbit } = await makePair(page, browser)
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await guest.route('**/_next/static/**/*.js', async (route) => {
    await held
    await route.continue()
  })
  await guest.goto(`/orbitas/${orbit}/descobrir?temporada=2`, { waitUntil: 'commit' })
  const title = await guest.locator('[data-position="0"] h2').innerText()
  let votes = 0
  guest.on('request', (r) => void (r.url().endsWith('/votes') && votes++))
  await button(guest, 'Curtir').click({ noWaitAfter: true })
  await button(guest, 'Talvez').click({ noWaitAfter: true })
  release()
  await expect(guest.getByText('1 de 2 votados')).toBeVisible()
  await guest.unrouteAll({ behavior: 'wait' })
  await guest.goto(`/orbitas/${orbit}/talvez`)
  await expect(guest.getByText(title)).toBeVisible()
  expect(votes).toBe(1)
})
