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
const places = (orbit: string, items: string[]) =>
  [
    // A caixa de e-mails de desenvolvimento muda com os outros testes.
    ...find('page.tsx').filter((path) => !path.startsWith('/dev/')),
    '/orbitas/[id]/descobrir?temporada=1',
    '/orbitas/[id]/votos?temporada=1',
    '/api/orbits/[id]/deck',
    '/api/orbits/[id]/deck?season=2',
    '/api/orbits/[id]/messages',
    '/api/orbits/[id]/unread',
    '/api/account/export',
    '/api/auth/get-session',
  ]
    .flatMap((path) =>
      path.includes('[item]') ? items.map((id) => path.replace('[item]', id)) : path,
    )
    .map((path) => path.replace('[id]', orbit))

/**
 * Cabeçalho da órbita e página são montados ao mesmo tempo, e o Next envia primeiro o que ficar
 * pronto. Os blocos viram uma lista ordenada e sem a numeração de envio: nenhum conteúdo se perde.
 */
const unordered = (html: string) =>
  html
    .replaceAll('"])</script><script nonce="NONCE">self.__next_f.push([1,"', '')
    .split('\\n')
    .map((block) => block.replace(/^[0-9a-f]+:/, '').replace(/\$([A-Z@]?)[0-9a-f]+\b/g, '$$$1#'))
    .sort()
    .join('\n')

/** Tudo o que sai do servidor para a pessoa, com cabeçalhos. Fica de fora só o que muda sempre. */
async function observe(page: Page, orbit: string, items: string[]) {
  const seen: Record<string, string> = {}
  for (const path of places(orbit, items)) {
    const response = await page.request.get(path)
    const headers = response.headers()
    expect(headers['cache-control'], path).toMatch(/no-store/)
    for (const name of ['date', 'set-cookie', 'keep-alive']) delete headers[name]
    const nonce = /nonce-([^']+)/.exec(headers['content-security-policy'] ?? '')?.[1]
    const all = `${response.status()} ${JSON.stringify(headers)}\n${await response.text()}`
    seen[path] = (nonce ? unordered(all.replaceAll(nonce, 'NONCE')) : all).replace(
      /"(exportedAt|updatedAt|expiresAt)": ?"[^"]+"/g,
      '"$1":"T"',
    )
  }
  return seen
}

test('nada do que uma pessoa vota ou favorita chega à outra, em tela, API, cabeçalho ou arquivo', async ({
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
  // Só curtido, curtido pelos dois e desistido: o detalhe de cada um também é comparado.
  const look = (who: Page) => observe(who, orbit, [ids[0]!, ids[3]!, ids[4]!])
  const post = async (who: Page, action: string, body: object) => {
    const { status, data } = await who.evaluate(
      async ([path, body]) => {
        const response = await fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        })
        return { status: response.status, data: await response.json() }
      },
      [`/api/orbits/${orbit}/${action}`, JSON.stringify(body)] as const,
    )
    expect(status).toBe(200)
    return data
  }
  const vote = async (who: Page, item: number, value: Value, endMatch = false) =>
    (await post(who, 'votes', { itemId: ids[item], value, endMatch })).match as null | {
      id: string
    }
  // Lia já votou em parte: o que Téo fizer nesses itens também não pode aparecer.
  await vote(lia, 0, 'DISLIKE')
  await vote(lia, 1, 'MAYBE')

  const before = await look(lia)
  expect(Object.keys(before).length).toBeGreaterThan(25)
  expect(await look(lia), 'sem ação nenhuma, nada muda').toEqual(before)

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
    ['relê tudo', () => look(teo)],
  ]
  for (const [name, act] of secrets) {
    await act()
    expect(await look(lia), `Téo ${name}`).toEqual(before)
  }

  // A prova enxerga o que é dos dois: o match muda a lista e o arquivo exportado.
  expect(await vote(lia, 3, 'LIKE')).toBeNull()
  const beforeMatch = await look(lia)
  expect(await vote(teo, 3, 'LIKE')).not.toBeNull()
  const matched = await look(lia)
  const changed = Object.keys(matched).filter((path) => matched[path] !== beforeMatch[path])
  expect(changed).toContain(`/orbitas/${orbit}/nossos`)
  expect(changed).toContain('/api/account/export')
  expect(changed).toContain(`/orbitas/${orbit}/chat`)
  // Ler a conversa é de cada um: não há "visto".
  await post(teo, 'read', { seq: 1 })
  expect(await look(lia), 'Téo lê a conversa').toEqual(matched)

  // O favorito é só de quem marca, mesmo em um match dos dois.
  await post(teo, 'favorite', { itemId: ids[3], favorite: true })
  expect(await look(lia), 'Téo favorita o match').toEqual(matched)
  // O plano é dos dois e aparece, sem o fuso de quem marcou.
  const plan = { itemId: ids[3], date: `${new Date().getFullYear() + 1}-01-20`, time: '20:00' }
  await post(teo, 'plan', { ...plan, timeZone: 'America/Manaus', revision: null })
  const planned = await look(lia)
  expect(planned[`/orbitas/${orbit}/nossos/${ids[3]}`]).toContain('Planejado')
  expect(JSON.stringify(planned)).not.toContain('Manaus')
  await post(teo, 'experience', { itemId: ids[3], completed: true })

  // Desfeito por Talvez ou por Não curtir, Lia recebe exatamente o mesmo.
  await vote(teo, 3, 'MAYBE', true)
  const ended = await look(lia)
  await vote(teo, 3, 'DISLIKE')
  expect(await look(lia)).toEqual(ended)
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
