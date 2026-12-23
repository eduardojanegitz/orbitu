import { expect, test, type Page } from '@playwright/test'
import { fakeImages } from '../support/images'
import { EPISODES, UNTRANSLATED } from '../support/seed-catalog'
import { awake, expectAccessible, watchErrors } from './checks'
import {
  acceptInvite,
  button,
  celebrate,
  createOrbit,
  heading,
  inviteLink,
  ip,
  link,
  makePair,
  otherDevice,
  register,
  skipMoments,
} from './journey'

const card = (page: Page) => page.locator('[data-position="0"]')
const title = (page: Page) => card(page).getByRole('heading').innerText()
const voted = (page: Page, text: string) => expect(page.getByText(text)).toBeVisible()
const saved = (page: Page) =>
  page.waitForResponse((r) => r.url().endsWith('/votes') && r.request().method() === 'POST')

async function voteOn(page: Page, name: 'Curtir' | 'Não curtir' | 'Talvez') {
  const current = await title(page)
  const done = saved(page)
  await button(page, name).click()
  expect((await done).status()).toBe(200)
  await expect(page.locator(`[data-position="0"] h2`).filter({ hasText: current })).toHaveCount(0)
  return current
}

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

test('vota antes do aceite, retoma de onde parou, filtra e chega ao fim', async ({ page }) => {
  // A ordem é sorteada por órbita: às vezes os dois primeiros votos fecham a temporada 2, e a
  // conquista abre por cima do baralho.
  await skipMoments(page)
  const errors = watchErrors(page)
  const referers = await fakeImages(page.context())
  await register(page)
  await createOrbit(page)
  await link(page, 'Começar a votar').click()
  await expect(heading(page, 'Série de teste')).toBeVisible()
  await expect(page.getByText(/Os matches começam quando o convite for aceito/)).toBeVisible()
  await voted(page, '0 de 7 votados')
  await expectAccessible(page)

  const seen = [await voteOn(page, 'Curtir')]
  const next = await title(page)
  await page.reload()
  await voted(page, '1 de 7 votados')
  expect(await title(page)).toBe(next)

  // Teclado e, ao voltar pelo histórico, nada de card repetido.
  await awake(button(page, 'Curtir'))
  const done = saved(page)
  await page.keyboard.press('ArrowLeft')
  await done
  seen.push(next)
  await link(page, 'Ver convite').click()
  await expect(heading(page, 'Convide Meu bem')).toBeVisible()
  await page.goBack()
  await voted(page, '2 de 7 votados')
  await expect.poll(() => title(page)).not.toBe(next)

  // A ordem é sorteada: só a temporada 1 tem mais cards que os dois votos já dados.
  await page.getByLabel('Temporada', { exact: true }).selectOption('1')
  await expect(page).toHaveURL(/temporada=1$/)
  await expect(card(page).getByText(/Temporada 1, episódio/)).toBeVisible()
  while (await card(page).count()) seen.push(await voteOn(page, 'Talvez'))
  await expect(heading(page, 'Temporada 1 completa')).toBeFocused()
  // A conquista da temporada abre 0,7 s depois do voto e engoliria um toque dado nesse instante.
  await page.waitForTimeout(1000)
  await link(page, 'Ver todas as temporadas').click()
  await expect(page).toHaveURL(/descobrir$/)
  await expect(heading(page, 'Temporada 1 completa')).toHaveCount(0)
  while (await card(page).count()) seen.push(await voteOn(page, 'Curtir'))
  await expect(heading(page, 'Você explorou tudo por aqui')).toBeVisible()
  await voted(page, '7 de 7 votados')
  await expectAccessible(page)

  expect([...seen].sort()).toEqual(EPISODES.map(([, , name]) => name ?? UNTRANSLATED).sort())
  expect(referers.length).toBeGreaterThan(0)
  expect(referers.every((referer) => referer === undefined)).toBe(true)
  expect(errors).toEqual([])
})

test('voto que falha devolve o card, e votar de novo funciona', async ({ page }) => {
  await fakeImages(page.context())
  await register(page)
  await createOrbit(page)
  await link(page, 'Começar a votar').click()
  await page.getByLabel('Temporada', { exact: true }).selectOption('2')
  await voted(page, '0 de 2 votados')
  // Vota no primeiro, para a falha acontecer no último card.
  await voteOn(page, 'Talvez')
  const last = await title(page)
  await page.route('**/votes', (route) => route.abort())
  await button(page, 'Curtir').click()
  await expect(page.getByText(`"${last}" voltou para o baralho.`)).toBeVisible()
  await voted(page, '1 de 2 votados')
  expect(await title(page)).toBe(last)
  await page.unroute('**/votes')
  await voteOn(page, 'Curtir')
  await expect(heading(page, 'Temporada 2 completa')).toBeVisible()
})

test('o match aparece para quem completa o par, e nada antes disso', async ({ page, browser }) => {
  test.slow() // Duas pessoas, do cadastro ao voto.
  const { guest, orbit } = await makePair(page, browser)
  await Promise.all([fakeImages(page.context()), fakeImages(guest.context())])
  const path = `/orbitas/${orbit}/descobrir`
  await page.goto(path)
  const liked: string[] = []
  while (await card(page).count()) liked.push(await voteOn(page, 'Curtir'))
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // A tela de quem ainda não votou não dá pista nenhuma.
  await guest.goto(path)
  await voted(guest, '0 de 7 votados')
  await expect(guest.getByText(/Téo (já|votou|curtiu)/)).toHaveCount(0)
  await voteOn(guest, 'Não curtir')
  await expect(guest.getByRole('dialog')).toHaveCount(0)
  const both = await voteOn(guest, 'Curtir')
  await celebrate(guest, both, 'Téo')
})

test('convite aceito com a tela aberta: o match seguinte é avisado', async ({ page, browser }) => {
  test.slow() // Duas pessoas, do cadastro ao voto.
  await fakeImages(page.context())
  await register(page, { name: 'Téo' })
  await createOrbit(page)
  const url = await inviteLink(page)
  await link(page, 'Começar a votar').click()
  await voted(page, '0 de 7 votados')

  const guest = await otherDevice(browser)
  await fakeImages(guest.context())
  await guest.goto(url)
  await link(guest, 'Criar conta e continuar').waitFor()
  await register(guest, { name: 'Lia', destination: '/convite/aceitar' })
  await acceptInvite(guest, 'Téo')
  await guest.reload()
  await link(guest, 'Começar a votar').click()
  await voted(guest, '0 de 7 votados')
  while (await card(guest).count()) await voteOn(guest, 'Curtir')

  const both = await voteOn(page, 'Curtir')
  await celebrate(page, both, 'Lia')
  await expect(page.getByText(/Os matches começam quando/)).toHaveCount(0)
  await expect(link(page, 'Você e Lia')).toBeVisible()
})

test('convidar de novo pergunta o que fazer com os votos', async ({ page }) => {
  await fakeImages(page.context())
  await register(page)
  await createOrbit(page)
  const orbitUrl = page.url()
  await link(page, 'Começar a votar').click()
  await voteOn(page, 'Curtir')
  await page.goto(orbitUrl)
  await button(page, 'Cancelar este convite').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar convite' }).click()
  await button(page, 'Criar novo convite').click()
  await expect(button(page, 'Manter meus votos')).toBeFocused()
  await expectAccessible(page)
  await button(page, 'Apagar meus votos').click()
  await expect(heading(page, 'Convide Meu bem')).toBeVisible()
  await link(page, 'Começar a votar').click()
  await voted(page, '0 de 7 votados')
})

for (const colorScheme of ['light', 'dark'] as const)
  test(`descobrir em ${colorScheme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme })
    await fakeImages(page.context())
    await register(page)
    await createOrbit(page)
    await link(page, 'Começar a votar').click()
    await page.getByLabel('Temporada', { exact: true }).selectOption('2')
    await voted(page, '0 de 2 votados')
    // A sinopse longa rola dentro do card, sem esconder texto nem votar.
    const long = page.locator('.deck-text').filter({ hasText: 'O do elevador parado' })
    const reach = () => long.evaluate((el) => (el.scrollTo(0, 9999), el.scrollTop))
    expect(await reach()).toBeGreaterThan(0)
    await expect(long).toHaveAttribute('tabindex', '0')
    while (!(await card(page).getByText(UNTRANSLATED).count())) await voteOn(page, 'Talvez')
    await expect(card(page).getByText(/Texto original em inglês/)).toBeVisible()
    await expect(card(page).getByRole('heading')).toHaveAttribute('lang', 'en')
    // Sem rolar, o card e os três botões cabem inteiros, e a barra de baixo não os cobre.
    await page.evaluate(() => scrollTo(0, 0))
    const bar = (await page.getByRole('navigation', { name: 'Áreas do app' }).boundingBox())!
    for (const name of ['Não curtir', 'Talvez', 'Curtir']) {
      await expect(button(page, name)).toBeInViewport({ ratio: 1 })
      const box = (await button(page, name).boundingBox())!
      if (info.project.name === 'mobile') expect(box.y + box.height).toBeLessThan(bar.y)
    }
    await expectAccessible(page)
    if (process.env.SHOTS)
      await page.screenshot({
        path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-descobrir.png`,
      })
  })
