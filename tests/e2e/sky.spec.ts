import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, watchErrors } from './checks'
import { heading, ip, link, makePair } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

async function act(page: Page, orbit: string, action: string, body: object) {
  const status = await page.evaluate(
    async ([path, body]) => {
      const headers = { 'content-type': 'application/json' }
      return (await fetch(path, { method: 'POST', headers, body })).status
    },
    [`/api/orbits/${orbit}/${action}`, JSON.stringify(body)] as const,
  )
  expect(status).toBe(200)
}
const star = (page: Page, name: string) => page.getByRole('button', { name })
const placeOf = (page: Page, name: string) => star(page, name).getAttribute('style')

for (const colorScheme of ['light', 'dark'] as const)
  test(`da lista ao céu e do céu ao match, em ${colorScheme}`, async ({ page, browser }, info) => {
    test.slow()
    const shot = async (name: string) => {
      if (process.env.SHOTS)
        await page.screenshot({
          path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-ceu-${name}.png`,
        })
    }
    const errors = watchErrors(page)
    const { guest, orbit } = await makePair(page, browser)
    await page.emulateMedia({ colorScheme })
    const at = `/orbitas/${orbit}/nossos`
    const deck = await page.request.get(`/api/orbits/${orbit}/deck`)
    const { cards } = (await deck.json()) as { cards: { id: string; title: string }[] }
    const id = (title: string) => cards.find((card) => card.title === title)!.id
    const match = async (title: string) => {
      for (const who of [page, guest])
        await act(who, orbit, 'votes', { itemId: id(title), value: 'LIKE' })
    }

    await page.goto(`${at}/ceu`)
    await expect(page.getByText(/O céu ainda está vazio/)).toBeVisible()
    await expectAccessible(page)

    for (const title of ['O da torradeira falante', 'O do vizinho saxofonista']) await match(title)
    await page.goto(at)
    await link(page, 'Céu').click()
    await expect(heading(page, 'O céu de vocês')).toBeVisible()
    await expect(page.getByText('2 matches.')).toBeVisible()
    const before = await placeOf(page, 'O da torradeira falante')

    // Um match novo acende ao vivo, e ninguém sai do lugar.
    await match('O da planta de plástico')
    await match('O da lasanha congelada')
    await match('O do elevador parado')
    await expect(page.getByText('5 matches. A temporada 1 é a que mais rendeu.')).toBeVisible()
    await expect(page.locator('.sky-star')).toHaveCount(4)
    expect(await placeOf(page, 'O da torradeira falante')).toBe(before)

    const year = new Date().getFullYear() + 1
    await act(guest, orbit, 'plan', {
      itemId: id('O da planta de plástico'),
      date: `${year}-05-10`,
      time: '20:00',
      timeZone: 'America/Sao_Paulo',
      revision: null,
    })
    const seen = { itemId: id('O do vizinho saxofonista'), completed: true }
    await act(guest, orbit, 'experience', seen)
    await act(guest, orbit, 'votes', {
      itemId: id('O da lasanha congelada'),
      value: 'DISLIKE',
      endMatch: true,
    })
    await page.reload()
    await expect(page.getByText('4 matches, 1 já visto.')).toBeVisible()
    await expect(star(page, 'O do vizinho saxofonista. Realizado')).toBeVisible()
    await expect(
      star(page, 'O da lasanha congelada. Este match não está mais ativo.'),
    ).toBeVisible()
    await expectAccessible(page)
    await shot('antes')

    // Escolher mostra qual é, inteiro acima da barra do celular.
    await star(page, 'O da planta de plástico. Planejado').click()
    const open = link(page, 'Abrir match')
    await expect(page.getByRole('heading', { name: 'O da planta de plástico' })).toBeVisible()
    await expect(page.getByText(/Planejado: .*10 de mai/)).toBeVisible()
    await expect(open).toBeInViewport({ ratio: 1 })
    await page.waitForTimeout(500)
    await expectAccessible(page)
    await shot('escolhida')
    await open.click()
    // O céu também tem este título: só o endereço prova que o match abriu.
    await expect(page).toHaveURL(new RegExp(id('O da planta de plástico')))
    await expect(heading(page, 'O da planta de plástico')).toBeVisible()

    await page.goBack()
    await expect(page).toHaveURL(/ceu$/)
    await link(page, 'Temporada 2').click()
    await expect(page).toHaveURL(/temporada=2$/)
    await expect(page.locator('.sky-star')).toHaveCount(1)
    await link(page, 'Lista').click()
    await expect(heading(page, 'Nossos matches')).toBeVisible()
    expect(errors).toEqual([])
  })

test('o céu inteiro funciona só pelo teclado', async ({ page, browser }) => {
  test.slow()
  const { guest, orbit } = await makePair(page, browser)
  const deck = await page.request.get(`/api/orbits/${orbit}/deck`)
  const { cards } = (await deck.json()) as { cards: { id: string }[] }
  for (const who of [page, guest])
    for (const card of cards) await act(who, orbit, 'votes', { itemId: card.id, value: 'LIKE' })
  await page.goto(`/orbitas/${orbit}/nossos/ceu`)
  const stars = page.locator('.sky-star')
  await expect(stars).toHaveCount(5)
  await stars.first().focus()
  for (let i = 0; i < 5; i++) {
    await expect(stars.nth(i)).toBeFocused()
    await page.keyboard.press(i % 2 ? 'Space' : 'Enter')
    await expect(stars.nth(i)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText(`Temporada 1, episódio ${i + 1}`)).toBeVisible()
    await page.keyboard.press('Tab')
  }
  await expect(link(page, 'Abrir match')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/nossos\/[0-9a-f-]{36}$/)
})
