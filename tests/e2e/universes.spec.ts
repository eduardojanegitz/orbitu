import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, watchErrors } from './checks'
import { startIn } from '../support/choice'
import { button, heading, ip, link, makePair, switchTo } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const items = (page: Page) => page.locator('ol.list-none > li')
const addItem = async (page: Page, title: string) => {
  await page.getByLabel('Nome do item').fill(title)
  await button(page, 'Adicionar item').click()
  await expect(items(page).filter({ hasText: title })).toBeVisible()
}

test('a dupla cria um universo, vota nele, e quem criou o item o apaga', async ({
  page: teo,
  browser,
}) => {
  test.slow()
  const errors = watchErrors(teo)
  const { guest: lia, orbit } = await makePair(teo, browser)
  const at = `/orbitas/${orbit}`

  // Téo cria pela tela, com capa desenhada.
  await teo.goto(`${at}/descobrir`)
  await link(teo, /trocar de universo$/).click()
  await link(teo, /^Montem um universo/).click()
  await expect(heading(teo, 'Universos da órbita')).toBeVisible()
  await teo.getByLabel('Nome', { exact: true }).fill('Restaurantes')
  await teo.getByRole('radio', { name: 'Prato' }).check()
  await button(teo, 'Criar universo').click()
  await expect(heading(teo, 'Restaurantes')).toBeVisible()
  await addItem(teo, 'Cantina')
  await addItem(teo, 'Pastelaria')
  await expectAccessible(teo)

  // Lia vê o universo, acrescenta um item e não pode editar os de Téo.
  await lia.goto(`${at}/universos`)
  await link(lia, /Restaurantes/).click()
  await expect(lia.getByText('Criado por Téo')).toBeVisible()
  await addItem(lia, 'Sushi')
  const cantina = items(lia).filter({ hasText: 'Cantina' })
  await expect(cantina.getByRole('button', { name: 'Editar' })).toHaveCount(0)
  await expect(cantina.getByRole('link', { name: 'Denunciar' })).toBeVisible()
  // Os dois mudam a ordem.
  await lia.getByRole('button', { name: 'Subir Sushi' }).click()
  await expect(items(lia).nth(1)).toContainText('Sushi')

  // No Descobrir, o universo aparece no grupo "Da órbita", na ordem da dupla.
  for (const who of [teo, lia]) {
    await who.goto(`${at}/descobrir`)
    await switchTo(who, 'Restaurantes')
    await expect(who.locator('[data-position="0"] h2')).toHaveText('Cantina')
    await expect(who.locator('[data-position="0"]').getByText('Da órbita')).toBeVisible()
  }
  await button(teo, 'Curtir').click()
  await button(lia, 'Curtir').click()
  const party = lia.getByRole('dialog', { name: 'Deu match!' })
  await expect(party.getByText('Você e Téo curtiram este item.')).toBeVisible()
  await party.getByRole('button', { name: 'Continuar' }).click()

  // Téo apaga o item: o match deixa de valer, e a conversa mostra o card sem o nome.
  await teo.goto(`${at}/universos`)
  await link(teo, /Restaurantes/).click()
  await items(teo).filter({ hasText: 'Cantina' }).getByRole('button', { name: 'Apagar' }).click()
  const dialog = teo.getByRole('dialog', { name: 'Apagar Cantina?' })
  await expect(dialog.getByText(/Se ele tiver um match/)).toBeVisible()
  await dialog.getByRole('button', { name: 'Apagar item' }).click()
  await expect(items(teo).filter({ hasText: 'Cantina' })).toHaveCount(0)
  await lia.goto(`${at}/chat`)
  await expect(lia.getByText('Téo criou o universo Restaurantes')).toBeVisible()
  await expect(lia.getByText('Item apagado')).toBeVisible()
  await expect(lia.getByText('Cantina')).toHaveCount(0)
  await lia.goto(`${at}/nossos`)
  await expect(lia.getByText('Cantina')).toHaveCount(0)

  // Só Téo apaga o universo, e a confirmação conta o item de Lia.
  await lia.goto(`${at}/universos`)
  await link(lia, /Restaurantes/).click()
  await expect(button(lia, 'Apagar universo')).toHaveCount(0)
  await teo.goto(`${at}/universos`)
  await link(teo, /Restaurantes/).click()
  await button(teo, 'Apagar universo').click()
  const confirm = teo.getByRole('dialog', { name: 'Apagar Restaurantes?' })
  await expect(confirm.getByText(/inclusive 1 item criado pela outra pessoa/)).toBeVisible()
  await confirm.getByRole('button', { name: 'Apagar universo' }).click()
  await expect(teo).toHaveURL(new RegExp(`${at}/universos$`))
  await expect(teo.getByText('Vocês ainda não criaram nenhum universo.')).toBeVisible()
  expect(errors).toEqual([])
})

test('quem ainda não escolheu vê todos os universos, abre Filmes e filtra por gênero', async ({
  page: teo,
  browser,
}) => {
  test.slow()
  const errors = watchErrors(teo)
  const { guest: lia, orbit } = await makePair(teo, browser)
  const at = `/orbitas/${orbit}`
  await startIn(orbit, null)

  await teo.goto(`${at}/descobrir`)
  await expect(heading(teo, 'O que vamos descobrir?')).toBeVisible()
  await expectAccessible(teo)
  await teo.getByRole('button', { name: /^Filmes/ }).click()
  await expect(teo.locator('[data-position="0"]').getByText('Filme', { exact: true })).toBeVisible()
  await expect(teo.getByText('0 de 10 votados')).toBeVisible()

  // O filtro fica no endereço, e o baralho acaba com a frase do gênero.
  await teo.getByLabel('Gênero').selectOption({ label: 'Comédia' })
  await expect(teo).toHaveURL(/filtro=comedy$/)
  await expect(teo.getByText('0 de 5 votados')).toBeVisible()
  const top = teo.locator('[data-position="0"] h2')
  const both = await top.innerText()
  // Rede lenta: os últimos votos ainda estão a caminho quando o filtro muda.
  await teo.route('**/votes', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500))
    await route.continue()
  })
  for (let left = 5; left > 0; left--) {
    const now = await top.innerText()
    await button(teo, 'Curtir').click()
    await expect(top.filter({ hasText: now })).toHaveCount(0)
  }
  await expect(heading(teo, 'Comédia: tudo votado')).toBeVisible()
  await link(teo, 'Ver tudo').click()
  await expect(teo.getByText('5 de 10 votados')).toBeVisible()
  await teo.unroute('**/votes')

  // A tela de todos marca o aberto e o progresso de Téo. Lia continua sem escolha nenhuma.
  await link(teo, /trocar de universo$/).click()
  const tile = teo.getByRole('button', { name: /^Filmes/ })
  await expect(tile).toContainText('Aberto agora')
  await expect(tile).toContainText('Você votou em 5')
  await expect(tile).toContainText('10 filmes')
  await lia.goto(`${at}/descobrir`)
  await expect(heading(lia, 'O que vamos descobrir?')).toBeVisible()
  await expect(lia.getByText(/Aberto agora|Você votou/)).toHaveCount(0)

  // O match fala de filme, na comemoração e na roleta.
  await lia.getByRole('button', { name: /^Filmes/ }).click()
  await lia.getByLabel('Gênero').selectOption({ label: 'Comédia' })
  await expect(lia.getByText('0 de 5 votados')).toBeVisible()
  const hers = await lia.locator('[data-position="0"] h2').innerText()
  await button(lia, 'Curtir').click()
  const party = lia.getByRole('dialog', { name: 'Deu match!' })
  await expect(party.getByRole('heading', { name: hers, exact: true })).toBeVisible()
  await expect(party.getByText('Você e Téo querem ver este filme.')).toBeVisible()
  await party.getByRole('button', { name: 'Continuar' }).click()
  expect(both).toMatch(/^Filme inventado/)
  expect(errors).toEqual([])
})

test('Viagens: filtro de destino, frase à vista com spoilers ocultos, match e plano', async ({
  page: teo,
  browser,
}, info) => {
  test.slow()
  const errors = watchErrors(teo)
  const { guest: lia, orbit } = await makePair(teo, browser)
  await startIn(orbit, 'viagens')
  const saved = await teo.request.post('/api/account/preferences', {
    headers: { origin: new URL(teo.url()).origin },
    data: { hideSpoilers: true },
  })
  expect(saved.status()).toBe(200)
  const top = (page: Page) => page.locator('[data-position="0"]')
  await teo.goto(`/orbitas/${orbit}/descobrir`)
  await expect(teo.getByText('0 de 60 votados')).toBeVisible()
  await teo.getByLabel('Destino').selectOption({ label: 'Mundo' })
  await expect(teo.getByText('0 de 24 votados')).toBeVisible()
  await expect(top(teo).getByText('Viagem', { exact: true })).toBeVisible()
  // Lugar não tem fim para contar: nada fica escondido.
  await expect(top(teo).locator('.universe-cover')).toBeVisible()
  await expect(teo.getByText('Sinopse e imagem ocultas.')).toHaveCount(0)
  await expect(button(teo, 'Mostrar')).toHaveCount(0)
  await expectAccessible(teo)
  const place = await top(teo).locator('h2').innerText()
  if (process.env.SHOTS)
    await teo.screenshot({ path: `${process.env.SHOTS}/${info.project.name}-viagens.png` })
  await button(teo, 'Curtir').click()
  await expect(teo.getByText('1 de 24 votados')).toBeVisible()

  // Lia passa o baralho dela até o mesmo lugar, que tem outra ordem.
  const { cards } = await (await lia.request.get(`/api/orbits/${orbit}/deck?tag=world`)).json()
  expect(cards[0].form).toBe('place')
  await lia.goto(`/orbitas/${orbit}/descobrir?filtro=world`)
  const party = lia.getByRole('dialog', { name: 'Deu match!' })
  for (let left = 24; left > 0; left--) {
    const now = await top(lia).locator('h2').innerText()
    await button(lia, now === place ? 'Curtir' : 'Não curtir').click()
    if (now === place) break
    await expect(top(lia).locator('h2').filter({ hasText: now })).toHaveCount(0)
  }
  await expect(party.getByText('Você e Téo querem conhecer este lugar.')).toBeVisible()
  await party.getByRole('link', { name: 'Combinar quando' }).click()
  await expect(heading(lia, 'Quando vai ser?')).toBeVisible()
  await expect(heading(lia, place)).toBeVisible()
  expect(errors).toEqual([])
})

for (const colorScheme of ['light', 'dark'] as const)
  test(`escolher um universo em ${colorScheme}`, async ({ page, browser }, info) => {
    await page.emulateMedia({ colorScheme })
    const { orbit } = await makePair(page, browser)
    await page.goto(`/orbitas/${orbit}/explorar`)
    await expect(heading(page, 'O que vamos descobrir?')).toBeVisible()
    await expectAccessible(page)
    if (process.env.SHOTS)
      await page.screenshot({
        path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-explorar.png`,
        fullPage: true,
      })
  })

for (const { slug, tag, filter, label, total, phrase } of [
  {
    slug: 'programas',
    tag: 'free',
    filter: 'De graça',
    label: 'Programa',
    total: 28,
    phrase: 'Você e Lia toparam este programa.',
  },
  {
    slug: 'jogos',
    tag: 'screen',
    filter: 'Tela',
    label: 'Jogo',
    total: 14,
    phrase: 'Você e Lia querem jogar este jogo.',
  },
])
  test(`${slug}: filtro, etiqueta e frase do match`, async ({ page: teo, browser }, info) => {
    test.slow()
    const errors = watchErrors(teo)
    const { guest: lia, orbit } = await makePair(teo, browser)
    await startIn(orbit, slug)
    await teo.goto(`/orbitas/${orbit}/descobrir`)
    await teo.getByLabel('Tipo').selectOption({ label: filter })
    await expect(teo.getByText(`0 de ${total} votados`)).toBeVisible()
    const top = teo.locator('[data-position="0"]')
    await expect(top.getByText(label, { exact: true })).toBeVisible()
    await expect(top.locator('.universe-cover')).toBeVisible()
    await expectAccessible(teo)
    if (process.env.SHOTS)
      await teo.screenshot({ path: `${process.env.SHOTS}/${info.project.name}-${slug}.png` })

    // Lia já curtiu o mesmo item; o match nasce no voto de Téo.
    const title = await top.locator('h2').innerText()
    const { cards } = await (await teo.request.get(`/api/orbits/${orbit}/deck?tag=${tag}`)).json()
    expect(cards[0].title).toBe(title)
    const voted = await lia.request.post(`/api/orbits/${orbit}/votes`, {
      headers: { origin: new URL(teo.url()).origin },
      data: { itemId: cards[0].id, value: 'LIKE' },
    })
    expect(voted.status()).toBe(200)
    await button(teo, 'Curtir').click()
    await expect(teo.getByRole('dialog', { name: 'Deu match!' }).getByText(phrase)).toBeVisible()
    expect(errors).toEqual([])
  })
