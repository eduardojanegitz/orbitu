import { expect, test, type Page } from '@playwright/test'
import { fakeImages } from '../support/images'
import { expectAccessible, watchErrors } from './checks'
import { button, heading, ip, link, makePair } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const TITLES = [
  'O da torradeira falante',
  'O do guarda-chuva emprestado',
  'O da planta de plástico',
  'O do vizinho saxofonista',
  'O da lasanha congelada',
  'O do elevador parado',
  'The Untranslated One',
]
const result = (page: Page) => page.getByRole('article')

async function likeAll(page: Page, orbit: string) {
  const deck = await page.request.get(`/api/orbits/${orbit}/deck`)
  const { cards } = (await deck.json()) as { cards: { id: string; title: string }[] }
  for (const { id } of cards) await act(page, orbit, 'votes', { itemId: id, value: 'LIKE' })
  return cards
}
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

for (const colorScheme of ['light', 'dark'] as const)
  test(`da roleta ao plano e à conversa, em ${colorScheme}`, async ({ page, browser }, info) => {
    test.slow()
    const shot = async (name: string) => {
      if (process.env.SHOTS)
        await page.screenshot({
          fullPage: true,
          path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-${name}.png`,
        })
    }
    const errors = watchErrors(page)
    const { guest, orbit } = await makePair(page, browser)
    await fakeImages(page.context())
    await page.emulateMedia({ colorScheme })

    // Sem match, não há roda nem botão em Nossos.
    await page.goto(`/orbitas/${orbit}/nossos/surpresa`)
    await expect(page.getByText(/ainda não há nenhum ativo/)).toBeVisible()
    await expectAccessible(page)

    await likeAll(page, orbit)
    const cards = await likeAll(guest, orbit)
    await page.goto(`/orbitas/${orbit}/nossos`)
    await link(page, 'Modo surpresa').click()
    await expect(heading(page, 'Modo surpresa')).toBeVisible()
    await expect(page.getByText('7 matches, todos com')).toBeVisible()
    await expectAccessible(page)
    await shot('roleta-antes')

    // A roda para no que o servidor sorteou.
    const answer = page.waitForResponse((r) => r.url().endsWith('/surprise'))
    await button(page, 'Girar').click()
    const { pick } = (await (await answer).json()) as { pick: { id: string; title: string } }
    await page.waitForTimeout(900)
    await shot('roleta-girando')
    await expect(result(page)).toBeFocused()
    await expect(result(page).getByRole('heading', { name: pick.title })).toBeVisible()
    expect(await underPointer(page)).toBe(codeOf(pick.title))
    await expectAccessible(page)
    await shot('roleta-resultado')

    // Sugerir só escreve: quem envia é a pessoa.
    await link(page, 'Sugerir na conversa').click()
    const field = page.getByRole('textbox', { name: 'Mensagem' })
    await expect(field).toHaveValue(`A roleta escolheu "${pick.title}". Topa ver?`)
    await guest.goto(`/orbitas/${orbit}/chat`)
    await expect(guest.getByText('A roleta escolheu')).toHaveCount(0)
    await button(page, 'Enviar').click()
    await expect(page.locator('.message').filter({ hasText: 'A roleta escolheu' })).toBeVisible()
    await expect(guest.getByText('A roleta escolheu')).toBeVisible()
    await expect(page).toHaveURL(/chat$/)
    await page.reload()
    await expect(field).toHaveValue('')

    // Marcar leva ao formulário já aberto.
    await page.goto(`/orbitas/${orbit}/nossos/surpresa`)
    await button(page, 'Girar').click()
    await button(page, 'Pular animação').click()
    await expect(result(page)).toBeFocused()
    const title = await result(page).getByRole('heading').innerText()
    await link(page, 'Marcar quando ver').click()
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
    await page.getByLabel('Data').fill(`${new Date().getFullYear() + 1}-05-10`)
    await page.getByLabel('Horário', { exact: true }).fill('20:00')
    await button(page, 'Salvar plano').click()
    await expect(button(page, 'Mudar plano')).toBeVisible()

    // Com data, sai do sorteio. Realizado, entra no de rever.
    const other = cards.find((card) => card.title !== title)!
    await act(guest, orbit, 'experience', { itemId: other.id, completed: true })
    await page.goto(`/orbitas/${orbit}/nossos/surpresa`)
    await expect(page.getByText('5 matches, todos com')).toBeVisible()
    await page.getByLabel('Sortear entre').selectOption('seen')
    await expect(page.getByText('Só um match entra aqui.')).toBeVisible()
    await button(page, 'Ver qual é').click()
    await expect(result(page).getByRole('heading', { name: other.title })).toBeVisible()
    await expect(link(page, 'Ver detalhes')).toBeVisible()
    expect(errors).toEqual([])
  })

test('com menos movimento e só pelo teclado: o mesmo resultado, sem repetir até todos saírem', async ({
  page,
  browser,
}) => {
  test.slow()
  const { guest, orbit } = await makePair(page, browser)
  await likeAll(guest, orbit)
  await likeAll(page, orbit)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`/orbitas/${orbit}/nossos/surpresa`)
  const seen: string[] = []
  for (let i = 0; i < 8; i++) {
    const answer = page.waitForResponse((r) => r.url().endsWith('/surprise'))
    await button(page, i ? 'Girar de novo' : 'Girar').press('Enter')
    const { pick } = (await (await answer).json()) as { pick: { title: string } }
    await expect(result(page).getByRole('heading', { name: pick.title })).toBeVisible({
      timeout: 1000,
    })
    await expect(result(page)).toBeFocused()
    expect(await underPointer(page)).toBe(codeOf(pick.title))
    await expect(page.getByText('Todos já saíram uma vez')).toHaveCount(i === 7 ? 1 : 0)
    seen.push(pick.title)
  }
  expect(seen.slice(0, 7).toSorted()).toEqual(TITLES.toSorted())
  expect(seen[7]).not.toBe(seen[6])
  await page.getByLabel('Temporada').selectOption('2')
  await expect(page.getByText('2 matches, todos com')).toBeVisible()
  await expect(result(page)).toHaveCount(0)

  // Sem conexão, explica e deixa tentar de novo.
  await page.context().setOffline(true)
  await button(page, 'Girar').click()
  await expect(page.getByText(/Confira sua conexão/)).toBeVisible()
  await page.context().setOffline(false)
  await button(page, 'Girar').click()
  await expect(result(page)).toBeFocused()
})

const codeOf = (title: string) => {
  const index = TITLES.indexOf(title)
  return index < 5 ? `T1E${index + 1}` : `T2E${index - 4}`
}
/** A fatia que de fato parou no ponteiro, pela posição na tela. */
const underPointer = (page: Page) =>
  page.evaluate(() => {
    const top = (el: Element) => {
      const { top, height, left, width } = el.getBoundingClientRect()
      return { y: top + height / 2, x: left + width / 2 }
    }
    const wheel = top(document.querySelector('.wheel')!)
    const distance = (el: Element) => {
      const { x, y } = top(el)
      return Math.abs(Math.atan2(x - wheel.x, wheel.y - y))
    }
    const texts = [...document.querySelectorAll('.wheel text')]
    return texts.toSorted((a, b) => distance(a) - distance(b))[0]!.textContent
  })
