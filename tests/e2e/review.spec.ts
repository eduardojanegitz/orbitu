import { expect, test, type Page } from '@playwright/test'
import { fakeImages } from '../support/images'
import { expectAccessible, watchErrors } from './checks'
import { button, celebrate, createOrbit, heading, ip, link, makePair, register } from './journey'

const ONE = 'O do elevador parado'
const TWO = 'The Untranslated One'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const row = (page: Page, title: string) => page.getByRole('listitem').filter({ hasText: title })
const dialog = (page: Page) => page.getByRole('dialog')
const inDialog = (page: Page, name: string) => dialog(page).getByRole('button', { name })

/** Vota igual nos dois episódios da temporada 2. */
async function voteSeasonTwo(
  page: Page,
  orbit: string,
  name: 'Curtir' | 'Talvez',
  matchWith?: string,
) {
  await page.goto(`/orbitas/${orbit}/descobrir?temporada=2`)
  for (const done of [0, 1]) {
    await expect(page.getByText(`${done} de 2 votados`)).toBeVisible()
    const saved = page.waitForResponse((r) => r.url().endsWith('/votes'))
    const title = await page.locator('[data-position="0"] h2').innerText()
    await button(page, name).click()
    expect((await saved).status()).toBe(200)
    if (matchWith) await celebrate(page, title, matchWith)
  }
  await expect(heading(page, 'Temporada 2 completa')).toBeVisible()
}

for (const colorScheme of ['light', 'dark'] as const)
  test(`Talvez e Meus votos, em ${colorScheme}`, async ({ page }, info) => {
    const shot = async (name: string) => {
      if (process.env.SHOTS)
        await page.screenshot({
          path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-${name}.png`,
        })
    }
    const errors = watchErrors(page)
    await page.emulateMedia({ colorScheme })
    await fakeImages(page.context())
    await register(page)
    await createOrbit(page)
    const orbit = new URL(page.url()).pathname.split('/')[2]!

    // Vazias, as duas telas levam ao baralho.
    await page.goto(`/orbitas/${orbit}/votos`)
    await expect(page.getByText('Você ainda não votou nesta órbita.')).toBeVisible()
    await expectAccessible(page)
    await link(page, 'Descobrir episódios').click()
    await link(page, 'Talvez').click()
    await expect(page.getByText('Nenhuma indecisão por aqui.')).toBeVisible()

    await voteSeasonTwo(page, orbit, 'Talvez')
    // Votar em tudo, mesmo sem par e só com Talvez, rende a figurinha da temporada.
    const won = page.getByRole('dialog', { name: 'Temporada inteira' })
    await won.getByRole('button', { name: 'Continuar' }).click()
    await expect(won).toHaveCount(0)
    await link(page, 'Talvez').click()
    await expect(row(page, ONE)).toBeVisible()
    await expect(row(page, TWO)).toBeVisible()
    await expectAccessible(page)
    await shot('talvez')

    // Pelo teclado: a linha decidida sai e o foco vai para a seguinte.
    await button(page, `Curtir: ${ONE}`).press('Enter')
    await expect(row(page, ONE)).toHaveCount(0)
    await expect(row(page, TWO)).toBeFocused()

    // Sem conexão, nada muda e o erro aparece.
    await page.route('**/votes', (route) => route.abort())
    await button(page, `Não curtir: ${TWO}`).click()
    await expect(page.getByText(/Não conseguimos falar com o servidor/)).toBeVisible()
    await expect(row(page, TWO)).toBeVisible()
    await page.unroute('**/votes')
    await button(page, `Não curtir: ${TWO}`).click()
    await expect(page.getByText('Nenhuma indecisão por aqui.')).toBeVisible()

    await link(page, 'Voltar para Descobrir').click()
    await link(page, 'Meus votos').click()
    await expect(row(page, ONE).getByText('Curti', { exact: true })).toBeVisible()
    await expect(row(page, TWO).getByText('Não curti', { exact: true })).toBeVisible()
    await expectAccessible(page)
    await shot('votos')
    await button(page, `Mudar voto: ${TWO}`).click()
    await expect(inDialog(page, 'Manter como está')).toBeFocused()
    await expect(dialog(page).getByText(/é um match/)).toHaveCount(0)
    await expectAccessible(page)
    await inDialog(page, 'Mudar para Talvez').click()
    await expect(row(page, TWO).getByText('Talvez', { exact: true })).toBeVisible()
    await expect(button(page, `Mudar voto: ${TWO}`)).toBeFocused()

    await page.getByLabel('Temporada').selectOption('1')
    await expect(page.getByText('Nenhum voto seu na temporada 1.')).toBeVisible()

    // Rever não devolve card ao baralho nem muda o progresso.
    await link(page, 'Voltar para Descobrir').click()
    await expect(page.getByText('2 de 7 votados')).toBeVisible()
    expect(errors.filter((error) => !error.includes('ERR_FAILED'))).toEqual([])
  })

test('desfazer um match pede confirmação e não conta quem mudou', async ({
  page,
  browser,
}, info) => {
  test.slow() // Duas pessoas, do cadastro ao voto.
  const { guest, orbit } = await makePair(page, browser)
  await Promise.all([fakeImages(page.context()), fakeImages(guest.context())])
  await voteSeasonTwo(page, orbit, 'Curtir')
  await page.goto(`/orbitas/${orbit}/votos`)
  await expect(row(page, ONE).getByText('Curti', { exact: true })).toBeVisible()
  await button(page, `Mudar voto: ${ONE}`).click()
  await expect(dialog(page)).toBeVisible()

  // O match nasce com a janela aberta: o voto não passa sem o aviso.
  await voteSeasonTwo(guest, orbit, 'Curtir', 'Téo')
  await inDialog(page, 'Mudar para Não curti').click()
  await expect(dialog(page).getByText(/Este episódio é um match/)).toBeVisible()
  await expect(dialog(page).getByText(/O app não diz quem mudou/)).toBeVisible()
  await expectAccessible(page)
  if (process.env.SHOTS)
    await page.screenshot({ path: `${process.env.SHOTS}/${info.project.name}-desfazer.png` })
  await inDialog(page, 'Manter como está').click()
  await expect(row(page, ONE).getByText('Curti, deu match')).toBeVisible()

  await button(page, `Mudar voto: ${ONE}`).click()
  await expect(dialog(page).getByText(/Este episódio é um match/)).toBeVisible()
  await inDialog(page, 'Mudar para Não curti').click()
  await expect(row(page, ONE).getByText('Não curti', { exact: true })).toBeVisible()

  // Do outro lado, só deixa de constar o match. Nada sobre quem mudou ou como.
  await guest.goto(`/orbitas/${orbit}/votos`)
  await expect(row(guest, ONE).getByText('Curti', { exact: true })).toBeVisible()
  await expect(row(guest, TWO).getByText('Curti, deu match')).toBeVisible()
  await expect(guest.getByRole('main').getByText(/mudou|Não curti|Téo/)).toHaveCount(0)

  // Curtir de novo reativa o match.
  await button(page, `Mudar voto: ${ONE}`).click()
  await inDialog(page, 'Mudar para Curti').click()
  await celebrate(page, ONE, 'Lia')
  await expect(row(page, ONE).getByText('Curti, deu match')).toBeVisible()

  // Quem não participa não encontra nenhuma das telas.
  await guest.context().clearCookies()
  await register(guest, { name: 'Eva' })
  for (const screen of ['descobrir', 'talvez', 'votos', 'nossos'])
    expect((await guest.goto(`/orbitas/${orbit}/${screen}`))!.status()).toBe(404)
})
