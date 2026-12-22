import { expect, test, type Page } from '@playwright/test'
import { awake, expectAccessible, watchErrors } from './checks'
import {
  button,
  celebrate,
  createOrbit,
  heading,
  inviteLink,
  ip,
  keepMoments,
  link,
  makePair,
  otherDevice,
  register,
} from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

type Card = { id: string; title: string; season: number }
const cardsOf = async (page: Page, orbit: string) =>
  ((await (await page.request.get(`/api/orbits/${orbit}/deck`)).json()) as { cards: Card[] }).cards
async function like(page: Page, orbit: string, itemId: string) {
  const status = await page.evaluate(
    async ([path, body]) => {
      const headers = { 'content-type': 'application/json' }
      return (await fetch(path, { method: 'POST', headers, body })).status
    },
    [`/api/orbits/${orbit}/votes`, JSON.stringify({ itemId, value: 'LIKE' })] as const,
  )
  expect(status).toBe(200)
}
const moment = (page: Page, name: string) => page.getByRole('dialog', { name })
const sticker = (page: Page, name: RegExp) => page.getByRole('button', { name })
const art = (page: Page) => page.getByRole('img', { name: /^Seu planeta/ })

for (const colorScheme of ['light', 'dark'] as const)
  test(`da conquista ao álbum, em ${colorScheme}`, async ({ page: teo, browser }, info) => {
    test.slow()
    const shot = async (name: string, fullPage = false) => {
      if (process.env.SHOTS)
        await teo.screenshot({
          path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-planeta-${name}.png`,
          fullPage,
        })
    }
    const { guest: lia, orbit } = await makePair(teo, browser)
    await teo.emulateMedia({ colorScheme })
    const errors = watchErrors(teo)
    await keepMoments(teo)
    const cards = await cardsOf(lia, orbit)
    const first = cards.filter(({ season }) => season === 1)
    for (const { id } of cards) await like(lia, orbit, id)
    for (const { id } of first.slice(1)) await like(teo, orbit, id)

    // O último card da temporada fecha cinco matches: primeiro o match, depois as conquistas.
    await teo.goto(`/orbitas/${orbit}/descobrir?temporada=1`)
    await button(teo, 'Curtir').click()
    await expect(teo.getByRole('dialog', { name: 'Deu match!' })).toBeVisible()
    await expect(teo.locator('dialog.moment')).toHaveCount(0)
    await celebrate(teo, first[0]!.title, 'Lia')
    const news = moment(teo, '2 figurinhas novas')
    await expect(news.getByText('Punhado de estrelas: Anel duplo')).toBeVisible()
    await expect(news.getByText('Temporada inteira: Selo')).toBeVisible()
    await teo.waitForTimeout(600)
    await expectAccessible(teo)
    await shot('novas')
    await news.getByRole('link', { name: 'Abrir o álbum' }).click()

    await expect(heading(teo, 'Seu planeta')).toBeVisible()
    await expect(news).toHaveCount(0)
    await expect(art(teo)).toBeVisible()
    // Decolagem, Primeiro contato, Punhado de estrelas e Temporada inteira.
    await expect(teo.locator('button.sticker')).toHaveCount(4)
    await expect(sticker(teo, /Punhado/)).toContainText('Nova')
    await expect(teo.getByText('Votar em todos os episódios de um universo')).toBeVisible()

    // Um cinto por vez; as outras combinam.
    const isWorn = (name: RegExp, worn = true) =>
      expect(sticker(teo, name)).toHaveAttribute('aria-pressed', String(worn))
    for (const name of [/Decolagem/, /Primeiro contato/, /Temporada inteira/, /Punhado/]) {
      await sticker(teo, name).click()
      await isWorn(name)
    }
    await isWorn(/Decolagem/, false)
    await teo.getByRole('radio', { name: 'Ilhas' }).check()
    await teo.getByRole('radio', { name: 'Amarelo' }).check()
    await expect(art(teo)).toHaveAttribute('aria-label', /Ilhas\. Cor: Amarelo/)
    await teo.waitForLoadState('networkidle')
    await expectAccessible(teo)
    await shot('album', true)

    // Guardado no servidor, e já sem novidade.
    await teo.reload()
    await isWorn(/Punhado/)
    await isWorn(/Primeiro contato/)
    await isWorn(/Decolagem/, false)
    await expect(teo.getByRole('radio', { name: 'Amarelo' })).toBeChecked()
    await expect(sticker(teo, /Punhado/)).not.toContainText('Nova')
    await teo.goto('/voce')
    await expect(link(teo, /Seu planeta/)).not.toContainText('nova')

    // Lia encontra as dela ao abrir Você, sem aviso em outra tela: uma por votar em tudo, e duas
    // que nasceram do que Téo fez. A Volta completa não vem: o universo de teste tem menos de 20
    // episódios (ADR 0038).
    await lia.goto(`/orbitas/${orbit}/nossos`)
    await expect(heading(lia, 'Nossos matches')).toBeVisible()
    await expect(lia.locator('dialog.moment')).toHaveCount(0)
    await lia.goto('/voce')
    await expect(link(lia, /Seu planeta/)).toContainText('3 figurinhas novas')
    await teo.goto(`/orbitas/${orbit}/nossos/ceu?temporada=1`)
    await expect(teo.locator('.sky-star')).toHaveCount(5)
    await shot('ceu', true)
    await teo.goto('/voce')
    await shot('voce')
    expect(errors).toEqual([])
  })

test('a Decolagem aparece para quem aceita, uma vez, e vai direto ao planeta', async ({
  page: teo,
  browser,
}, info) => {
  test.slow()
  await register(teo, { name: 'Téo' })
  await createOrbit(teo)
  const url = await inviteLink(teo)
  const lia = await otherDevice(browser)
  await lia.goto(url)
  await link(lia, 'Criar conta e continuar').waitFor()
  await register(lia, { name: 'Lia', destination: '/convite/aceitar' })
  await button(lia, 'Aceitar convite').click()
  const news = moment(lia, 'Decolagem')
  await expect(news.getByText(/Você ganhou um anel simples/)).toBeVisible()
  await expect(lia).toHaveURL(/orbitas\/[0-9a-f-]{36}/)
  await lia.waitForTimeout(600)
  await expectAccessible(lia)
  if (process.env.SHOTS)
    await lia.screenshot({
      path: `${process.env.SHOTS}/${info.project.name}-planeta-decolagem.png`,
    })

  // Daqui em diante, só pelo teclado.
  await expect(news.getByRole('button', { name: 'Colocar no planeta' })).toBeFocused()
  await lia.keyboard.press('Enter')
  await expect(news).toHaveCount(0)
  await expect(lia.getByText('A peça está no seu planeta.')).toBeVisible()
  await lia.reload()
  await expect(heading(lia, 'Você e Téo')).toBeVisible()
  await expect(lia.locator('dialog.moment')).toHaveCount(0)
  await lia.goto('/voce/planeta')
  const ring = sticker(lia, /Decolagem/)
  await expect(ring).toHaveAttribute('aria-pressed', 'true')
  const before = (await art(lia).getAttribute('aria-label'))!
  const chosen = lia.getByRole('radio', { checked: true }).first()
  await awake(chosen)
  await chosen.focus()
  // O planeta de partida varia, e no Safari a seta não volta do último para o primeiro.
  const last = await chosen.evaluate(
    (el) => el === [...document.getElementsByName((el as HTMLInputElement).name)].at(-1),
  )
  await lia.keyboard.press(last ? 'ArrowLeft' : 'ArrowRight')
  await expect(art(lia)).not.toHaveAttribute('aria-label', before)
  await ring.focus()
  await lia.keyboard.press('Space')
  await expect(ring).toHaveAttribute('aria-pressed', 'false')
})

test('se o servidor não guarda, a tela avisa e volta ao que era', async ({ page, browser }) => {
  test.slow()
  await makePair(page, browser)
  await page.goto('/voce/planeta')
  const ring = sticker(page, /Decolagem/)
  await expect(ring).toBeVisible()
  await page.waitForLoadState('networkidle')
  await page.route('**/api/account/planet', (route) => route.abort())
  await ring.click()
  await expect(page.getByText(/sem conexão|internet|conexão/i)).toBeVisible()
  await expect(ring).toHaveAttribute('aria-pressed', 'false')
  await page.unrouteAll()
  const saved = page.waitForResponse('**/api/account/planet')
  await ring.click()
  await expect(ring).toHaveAttribute('aria-pressed', 'true')
  await saved
  await page.reload()
  await expect(ring).toHaveAttribute('aria-pressed', 'true')
})
