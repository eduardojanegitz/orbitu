import { expect, test, type Page } from '@playwright/test'
import { fakeImages } from '../support/images'
import { expectAccessible, watchErrors } from './checks'
import { button, celebrate, createOrbit, heading, ip, link, makePair, register } from './journey'

const ONE = 'O do elevador parado'
const TWO = 'The Untranslated One'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const row = (page: Page, title: string) => page.getByRole('listitem').filter({ hasText: title })
const card = (page: Page) => page.locator('[data-position="0"]')
const top = (page: Page) => card(page).getByRole('heading').innerText()
const orbitOf = (page: Page) => new URL(page.url()).pathname.split('/')[2]!

async function like(page: Page) {
  const title = await top(page)
  const saved = page.waitForResponse((r) => r.url().endsWith('/votes'))
  await button(page, 'Curtir').click()
  expect((await saved).status()).toBe(200)
  return title
}

for (const colorScheme of ['light', 'dark'] as const)
  test(`comemoração e lista de matches, em ${colorScheme}`, async ({ page, browser }, info) => {
    test.slow() // Duas pessoas, do cadastro ao voto.
    const shot = async (on: Page, name: string) => {
      if (process.env.SHOTS)
        await on.screenshot({
          path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-${name}.png`,
        })
    }
    const errors = watchErrors(page)
    const { guest, orbit } = await makePair(page, browser)
    await Promise.all([fakeImages(page.context()), fakeImages(guest.context())])
    await Promise.all([page.emulateMedia({ colorScheme }), guest.emulateMedia({ colorScheme })])

    await guest.goto(`/orbitas/${orbit}/nossos`)
    await expect(guest.getByText(/^Nenhum match por aqui/)).toBeVisible()
    await expectAccessible(guest)
    await shot(guest, 'nossos-vazia')

    await page.goto(`/orbitas/${orbit}/descobrir?temporada=2`)
    await like(page)
    await expect(page.getByText('1 de 2 votados')).toBeVisible()
    await like(page)
    await expect(heading(page, 'Temporada 2 completa')).toBeVisible()

    // Nada de comemorar antes da resposta do servidor.
    await guest.goto(`/orbitas/${orbit}/descobrir?temporada=2`)
    let answer = () => {}
    const held = new Promise<void>((resolve) => (answer = resolve))
    await guest.route('**/votes', async (route) => {
      await held
      await route.continue()
    })
    const first = await top(guest)
    await button(guest, 'Curtir').click()
    await expect(guest.getByText('1 de 2 votados')).toBeVisible()
    await guest.waitForTimeout(1200)
    await expect(guest.getByRole('dialog')).toHaveCount(0)
    // Dois votos esperando juntos: duas comemorações, uma por vez.
    const second = await top(guest)
    await button(guest, 'Curtir').click()
    answer()
    const party = guest.getByRole('dialog', { name: 'Deu match!' })
    await expect(party).toHaveCount(1)
    await expect(button(guest, 'Continuar')).toBeFocused()
    const shown = await party.getByRole('heading', { level: 3 }).innerText()
    await guest.waitForTimeout(3000)
    await expectAccessible(guest)
    await shot(guest, 'match')
    await celebrate(guest, shown, 'Téo')
    await celebrate(guest, shown === first ? second : first, 'Téo')
    await expect(guest.getByRole('dialog')).toHaveCount(0)

    // Quem votou primeiro encontra os matches na lista, sem comemoração.
    await page.goto(`/orbitas/${orbit}`)
    await link(page, /^2 matches/).click()
    await expect(row(page, ONE)).toBeVisible()
    await expect(row(page, TWO)).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)

    // Desfeito pela outra pessoa: só muda de lugar.
    await guest.goto(`/orbitas/${orbit}/votos`)
    await button(guest, `Mudar voto: ${TWO}`).click()
    await button(guest, 'Mudar para Talvez').click()
    await expect(row(guest, TWO).getByText('Talvez', { exact: true })).toBeVisible()
    for (const each of [page, guest]) {
      await each.goto(`/orbitas/${orbit}/nossos`)
      await expect(row(each, TWO).getByText('Este match não está mais ativo.')).toBeVisible()
      await expect(row(each, ONE).getByText(/ativo/)).toHaveCount(0)
      await expect(each.getByText(/Talvez|mudou|desfez/)).toHaveCount(0)
    }
    await expectAccessible(page)
    await shot(page, 'nossos')
    expect(errors).toEqual([])
  })

test('esconder spoilers vale na conta, e cada item pode ser mostrado', async ({ page }, info) => {
  const referers = await fakeImages(page.context())
  await register(page)
  await createOrbit(page)
  const orbit = orbitOf(page)
  await page.goto(`/orbitas/${orbit}/nossos`)
  await expect(page.getByText(/depois que o convite for aceito/)).toBeVisible()
  // Outra temporada: a imagem do card conferido abaixo não pode já estar guardada no navegador.
  await page.goto(`/orbitas/${orbit}/descobrir?temporada=1`)
  await expect(card(page).getByText(/Sinopse inventada|A synopsis/)).toBeVisible()
  await expect(button(page, 'Mostrar')).toHaveCount(0)

  await link(page, 'Você').click()
  await page.getByRole('link', { name: /^Preferências/ }).click()
  const toggle = page.getByRole('switch', { name: 'Esconder possíveis spoilers' })

  // Sem salvar, a chave volta: nada de proteção que não existe.
  await page.route('**/preferences', (route) => route.abort())
  await toggle.click()
  await expect(page.getByText('A mudança não foi salva. Tente de novo.')).toBeVisible()
  await expect(toggle).not.toBeChecked()
  await page.unroute('**/preferences')
  const saved = page.waitForResponse((r) => r.url().endsWith('/preferences') && r.ok())
  await toggle.click()
  await saved
  await expect(toggle).toBeChecked()
  await expectAccessible(page)

  // Voltar pelo histórico não traz a página antiga, sem proteção.
  await page.goBack()
  await page.goBack()
  await expect(card(page).getByText('Sinopse e imagem ocultas.')).toBeVisible()
  await expect(page.getByText(/Sinopse inventada|A synopsis/)).toHaveCount(0)

  // Em uma visita nova, nenhuma imagem é pedida até a pessoa mostrar.
  referers.length = 0
  await page.goto(`/orbitas/${orbit}/descobrir?temporada=2`)
  await expect(card(page).getByText('Sinopse e imagem ocultas.')).toBeVisible()
  await expectAccessible(page)
  if (process.env.SHOTS)
    await page.screenshot({ path: `${process.env.SHOTS}/${info.project.name}-spoiler.png` })
  expect(referers).toHaveLength(0)
  await card(page).getByRole('button', { name: 'Mostrar' }).click()
  await expect(card(page).getByText(/Sinopse inventada|A synopsis/)).toBeVisible()
  await expect(card(page).locator('img')).toBeVisible()
  await expect(card(page).getByRole('button', { name: 'Ocultar' })).toBeFocused()
  expect(referers).toHaveLength(1)

  // O próximo card continua protegido, e as listas também.
  const title = await top(page)
  await button(page, 'Talvez').click()
  await expect(page.getByText('1 de 2 votados')).toBeVisible()
  await expect(card(page).getByText('Sinopse e imagem ocultas.')).toBeVisible()
  await link(page, 'Talvez').click()
  await button(page, `Mostrar imagem: ${title}`).click()
  await expect(row(page, title).locator('img')).toBeVisible()
  await expect(row(page, title)).toBeFocused()
})
