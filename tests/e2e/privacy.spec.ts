import { readdirSync, readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { FAKE_PORT } from '../support/fake-ably'
import { allowExports } from '../support/limits'
import { COLLECTION, FILMS } from '../support/seed-catalog'
import { fakeSubscription, toggle } from './device'
import {
  acceptInvite,
  button,
  createOrbit,
  inviteLink,
  ip,
  link,
  makePair,
  otherDevice,
  register,
  skipMoments,
} from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

type Value = 'LIKE' | 'DISLIKE' | 'MAYBE'

/** Arquivos do app com esse nome, e o endereço que cada um atende. */
const find = (name: string) =>
  readdirSync('src/app', { recursive: true, encoding: 'utf8' })
    .map((file) => `/${file.replaceAll('\\', '/')}`)
    .filter((file) => file.endsWith(`/${name}`))
    .map((file) => ({
      file: `src/app${file}`,
      path: file.slice(0, -name.length - 1).replace(/\/\([^)]+\)/g, '') || '/',
    }))

// A caixa de e-mails de desenvolvimento muda com os outros testes.
const pages = find('page.tsx')
  .map(({ path }) => path)
  .filter((path) => !path.startsWith('/dev/'))
/** Pelo código, toda rota que responde a GET. De fora, só as que não são de uma pessoa. */
const reads = find('route.ts')
  .filter(({ file }) => /^export .*\bGET\b/m.test(readFileSync(file, 'utf8')))
  .map(({ path }) => path.replace('[...all]', 'get-session'))
  .filter((path) => !['/api/health', '/api/cron/daily'].includes(path))

/** Toda tela e toda leitura que a pessoa alcança. As novas entram sozinhas. */
const places = (orbit: string, items: string[], universe: string) =>
  [
    ...pages,
    ...reads,
    '/orbitas/[id]/descobrir?temporada=1',
    '/orbitas/[id]/votos?temporada=1',
    '/orbitas/[id]/nossos/ceu?temporada=1',
    '/api/orbits/[id]/deck?season=2',
    '/api/orbits/[id]/deck?tag=comedy',
  ]
    .flatMap((path) =>
      path.includes('[item]') ? items.map((id) => path.replace('[item]', id)) : path,
    )
    .map((path) => path.replace('[id]', orbit).replace('[universeId]', universe))

/**
 * O que o React usa para encaixar cada bloco no lugar, e o contorno de carregamento, sempre igual.
 * Uma tela de não encontrado enviada depois do contorno vem com uma marca própria, sem dado nenhum.
 */
const PLUMBING =
  /^<(!--|\/|template data-dgst="NEXT_HTTP_ERROR_FALLBACK;404"|template id="[BP]:|div hidden="" id="S:|div hidden id="S:|[^>]*class="(bone|page-skeleton))/
const PLUMBING_SCRIPT =
  /<script nonce="NONCE">(\$R[A-Z]|requestAnimationFrame\(function\(\)\{\$RT)[\s\S]*?<\/script>/g

/**
 * Moldura e página são montadas ao mesmo tempo, e o Next envia primeiro o que ficar pronto: o mesmo
 * conteúdo pode vir no lugar ou em um bloco depois. Os dados enviados viram uma lista ordenada e
 * completa, com repetições. Da parte em HTML, que repete esses dados, ficam as etiquetas e os textos.
 */
function unordered(page: string) {
  let data = ''
  const html = page.replace(
    /<script nonce="NONCE">self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)<\/script>/g,
    (_, piece: string) => {
      data += JSON.parse(piece) as string
      return ''
    },
  )
  expect(data.length).toBeGreaterThan(1000)
  const blocks = data
    .split('\n')
    .map((block) => block.replace(/^[0-9a-f]+:/, '').replace(/\$([A-Z@]?)[0-9a-f]+\b/g, '$$$1#'))
  const tags = html
    .replace(PLUMBING_SCRIPT, '')
    .split(/(?=<)/)
    .filter((tag) => !PLUMBING.test(tag))
  return [...blocks.sort(), ...[...new Set(tags)].sort()].join('\n')
}

/** Tudo o que sai do servidor para a pessoa, com cabeçalhos. Fica de fora só o que muda sempre. */
async function observe(page: Page, orbit: string, items: string[], universe: string) {
  const seen: Record<string, string> = {}
  await allowExports(orbit)
  for (const path of places(orbit, items, universe)) {
    const response = await page.request.get(path)
    const headers = response.headers()
    expect(response.status(), path).not.toBe(429)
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
  test.setTimeout(300_000)
  const { guest: lia, orbit } = await makePair(teo, browser)
  // O aparelho de Lia recebe avisos: um push também é algo que chega a ela.
  const pushes = await fakeSubscription(lia.context())
  await lia.goto('/voce/notificacoes')
  await toggle(lia, 'Receber avisos aqui').click()
  await expect(toggle(lia, 'Receber avisos aqui')).toBeChecked()
  const deck = (await (await lia.request.get(`/api/orbits/${orbit}/deck`)).json()) as {
    cards: { id: string; title: string }[]
  }
  const ids = deck.cards.map(({ id }) => id)
  // Um universo da órbita, com itens dos dois, já existe antes da comparação (ADR 0039).
  const created = await lia.evaluate(async (orbit) => {
    const call = async (path: string, body: object) =>
      (
        await fetch(`/api/orbits/${orbit}/${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
      ).json()
    const { id } = await call('universes', { name: 'Passeios', description: '', cover: 'map' })
    const praia = await call('universes/items', {
      universeId: id,
      title: 'Praia',
      description: 'Domingo',
    })
    return { universe: id as string, praia: praia.id as string }
  }, orbit)
  // Só curtido, curtido pelos dois e desistido: o detalhe de cada um também é comparado.
  const look = (who: Page) => observe(who, orbit, [ids[0]!, ids[3]!, ids[4]!], created.universe)
  /** O que sai sem ela pedir: avisos ao vivo e no aparelho. Os dois saem depois da resposta. */
  const signals = async () => {
    await lia.waitForTimeout(300)
    const live = await fetch(`http://localhost:${FAKE_PORT}/test/orbit:${orbit}/notices`)
    return { live: ((await live.json()) as unknown[]).length, pushes: await pushes() }
  }
  const send = async (who: Page, path: string, body: object) => {
    const { status, data } = await who.evaluate(
      async ([path, body]) => {
        const response = await fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        })
        return { status: response.status, data: await response.json() }
      },
      [path, JSON.stringify(body)] as const,
    )
    expect(status).toBe(200)
    return data
  }
  const post = (who: Page, action: string, body: object) =>
    send(who, `/api/orbits/${orbit}/${action}`, body)
  const prefer = (who: Page, body: object) => send(who, '/api/account/preferences', body)
  const planet = (who: Page, body: object) => send(who, '/api/account/planet', body)
  const vote = async (who: Page, item: number, value: Value, endMatch = false) =>
    (await post(who, 'votes', { itemId: ids[item], value, endMatch })).match as null | {
      id: string
    }
  // Lia já votou em parte: o que Téo fizer nesses itens também não pode aparecer.
  await vote(lia, 0, 'DISLIKE')
  await vote(lia, 1, 'MAYBE')
  // Téo põe dois itens no universo da órbita; Lia vota no dela.
  const add = async (title: string) =>
    (await post(teo, 'universes/items', { universeId: created.universe, title, description: '' }))
      .id as string
  const [cinema, museu] = [await add('Cinema'), await add('Museu')]
  await post(lia, 'votes', { itemId: created.praia, value: 'MAYBE' })

  const before = await look(lia)
  const quiet = await signals()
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
    [
      'muda as próprias preferências e liga e desliga avisos',
      async () => {
        await prefer(teo, { hideSpoilers: true, sound: true, haptics: true })
        for (const category of ['notifyMatches', 'notifyMessages', 'notifyReminders'])
          await prefer(teo, { [category]: false })
      },
    ],
    // Votar em tudo acabou de dar a Téo uma conquista, que Lia também não pode perceber. A Volta
    // completa não vem: o universo de teste tem menos de 20 episódios (ADR 0038).
    [
      'coloca no planeta o que ganhou por votar',
      async () => {
        await planet(teo, { key: 'season', worn: true })
        await planet(teo, { seen: ['takeoff', 'season'] })
      },
    ],
    [
      'troca de universo e volta',
      async () => {
        await teo.goto(`/orbitas/${orbit}/descobrir`)
        const picker = teo.getByLabel('Universo')
        await picker.selectOption({ label: COLLECTION })
        // A ordem do baralho é sorteada: qualquer um dos filmes serve.
        const film = teo.getByRole('heading', { name: new RegExp(FILMS.join('|')) }).first()
        await expect(film).toBeVisible()
        await picker.selectOption({ label: 'Série de teste' })
        await expect(film).toBeHidden()
      },
    ],
    [
      'vota nos itens do universo da órbita, inclusive no que Lia deixou em Talvez',
      async () => {
        await post(teo, 'votes', { itemId: created.praia, value: 'LIKE' })
        await post(teo, 'votes', { itemId: cinema, value: 'LIKE' })
      },
    ],
    [
      'edita o item em que votou',
      () => post(teo, 'universes/items/edit', { itemId: cinema, title: 'Cinema', description: '' }),
    ],
    [
      'abre a conversa ao vivo e os matches',
      () => Promise.all([post(teo, 'live', {}), post(teo, 'seen', {})]),
    ],
  ]
  for (const [name, act] of secrets) {
    await act()
    expect(await look(lia), `Téo ${name}`).toEqual(before)
    expect(await signals(), `Téo ${name}`).toEqual(quiet)
  }

  // Apagar um item em que Téo votou muda para Lia exatamente as mesmas telas que apagar um sem voto.
  const removal = async (itemId: string) => {
    const was = await look(lia)
    await post(teo, 'universes/items/remove', { itemId })
    const now = await look(lia)
    return Object.keys(now)
      .filter((path) => now[path] !== was[path])
      .sort()
  }
  const afterVoted = await removal(cinema)
  expect(afterVoted.length).toBeGreaterThan(0)
  expect(await removal(museu)).toEqual(afterVoted)
  expect(await signals()).toEqual(quiet)

  // A prova enxerga o que é dos dois: o match muda a lista e o arquivo exportado.
  expect(await vote(lia, 3, 'LIKE')).toBeNull()
  const beforeMatch = await look(lia)
  expect(await vote(teo, 3, 'LIKE')).not.toBeNull()
  const matched = await look(lia)
  const changed = Object.keys(matched).filter((path) => matched[path] !== beforeMatch[path])
  expect(changed).toContain(`/orbitas/${orbit}/nossos`)
  expect(changed).toContain(`/orbitas/${orbit}/nossos/ceu`)
  expect(changed).toContain('/api/account/export')
  expect(changed).toContain(`/orbitas/${orbit}/chat`)
  // Os canais também funcionam: o match sai uma vez em cada um.
  const told = await signals()
  expect(told).toEqual({ live: quiet.live + 1, pushes: quiet.pushes + 1 })
  // Ler a conversa e ver o match são de cada um: não há "visto".
  await post(teo, 'read', { seq: 1 })
  await post(teo, 'seen', { itemId: ids[3] })
  expect(await look(lia), 'Téo lê a conversa e vê o match').toEqual(matched)

  // A superfície e a cor são dos dois, e só no céu. As peças continuam só de Téo.
  await planet(teo, { key: 'contact', worn: true })
  expect(await look(lia), 'Téo coloca a Lua').toEqual(matched)
  await allowExports(orbit)
  const { planet: now } = await (await teo.request.get('/api/account/export')).json()
  await planet(teo, { surface: now.surface === 'bands' ? 'plain' : 'bands', color: now.color })
  const repainted = await look(lia)
  const sky = `/orbitas/${orbit}/nossos/ceu`
  expect(
    Object.keys(repainted)
      .filter((path) => repainted[path] !== matched[path])
      .sort(),
  ).toEqual([sky, `${sky}?temporada=1`])
  expect(await signals()).toEqual(told)
  await planet(teo, now)
  expect(await look(lia)).toEqual(matched)

  // O sorteio é só de quem girou.
  expect((await post(teo, 'surprise', {})).pick.id).toBe(ids[3])
  expect(await look(lia), 'Téo gira a roleta').toEqual(matched)
  expect(await signals()).toEqual(told)
  // O favorito é só de quem marca, mesmo em um match dos dois.
  await post(teo, 'favorite', { itemId: ids[3], favorite: true })
  expect(await look(lia), 'Téo favorita o match').toEqual(matched)
  expect(await signals()).toEqual(told)
  // O plano é dos dois e aparece, sem o fuso de quem marcou.
  const plan = { itemId: ids[3], date: `${new Date().getFullYear() + 1}-01-20`, time: '20:00' }
  await post(teo, 'plan', { ...plan, timeZone: 'America/Manaus', revision: null })
  const planned = await look(lia)
  expect(planned[`/orbitas/${orbit}/nossos/${ids[3]}`]).toContain('Planejado')
  expect(JSON.stringify(planned)).not.toContain('Manaus')
  await post(teo, 'experience', { itemId: ids[3], completed: true })
  const last = await signals()

  // Desfeito por Talvez ou por Não curtir, Lia recebe exatamente o mesmo.
  await vote(teo, 3, 'MAYBE', true)
  const ended = await look(lia)
  await vote(teo, 3, 'DISLIKE')
  expect(await look(lia)).toEqual(ended)
  // Nem o match desfeito, nem o refeito avisa no aparelho. Desfeito, nem ao vivo.
  expect(await signals()).toEqual(last)
  await vote(teo, 3, 'LIKE')
  expect((await signals()).pushes).toBe(last.pushes)

  // Uma conquista ganha em outra órbita não chega: Téo forma o Punhado de estrelas com Mara,
  // coloca a peça e confere o álbum. Lia não pode descobrir nem que essa órbita existe.
  const settled = await look(lia)
  const calm = await signals()
  await createOrbit(teo, 'Mara')
  const invite = await inviteLink(teo)
  const mara = await otherDevice(browser)
  await skipMoments(mara)
  await mara.goto(invite)
  await link(mara, 'Criar conta e continuar').waitFor()
  await register(mara, { name: 'Mara', destination: '/convite/aceitar' })
  await acceptInvite(mara, 'Téo')
  const other = new URL(mara.url()).pathname.split('/')[2]!
  for (const who of [mara, teo])
    for (const itemId of ids.slice(0, 5))
      await send(who, `/api/orbits/${other}/votes`, { itemId, value: 'LIKE' })
  await allowExports(orbit)
  const album = await (await teo.request.get('/api/account/export')).json()
  expect(JSON.stringify(album)).toContain('"handful"')
  await planet(teo, { key: 'handful', worn: true })
  await planet(teo, { seen: ['handful'] })
  expect(await look(lia), 'Téo ganha e usa uma conquista de outra órbita').toEqual(settled)
  expect(await signals()).toEqual(calm)
  await mara.context().close()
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
