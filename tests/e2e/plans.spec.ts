import { expect, test, type Page } from '@playwright/test'
import { fakeImages } from '../support/images'
import { expectAccessible, watchErrors } from './checks'
import { button, heading, ip, link, makePair } from './journey'

const ONE = 'O do elevador parado'
const TWO = 'The Untranslated One'
const year = new Date().getFullYear() + 1

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const row = (page: Page, title: string) => page.getByRole('listitem').filter({ hasText: title })
const plan = (page: Page) =>
  page.locator('section').filter({ hasText: /Quando vocês vão ver|O plano de vocês/ })
const inDialog = (page: Page, name: string) =>
  page.getByRole('dialog').getByRole('button', { name })

async function likeSeasonTwo(page: Page, orbit: string, celebrating = false) {
  await page.goto(`/orbitas/${orbit}/descobrir?temporada=2`)
  for (const done of [0, 1]) {
    await expect(page.getByText(`${done} de 2 votados`)).toBeVisible()
    const saved = page.waitForResponse((r) => r.url().endsWith('/votes'))
    await button(page, 'Curtir').click()
    expect((await saved).status()).toBe(200)
    if (celebrating && done === 0) await button(page, 'Continuar').click()
  }
}

async function schedule(page: Page, date: string, time: string) {
  await page.getByLabel('Data').fill(date)
  await page.getByLabel('Horário', { exact: true }).fill(time)
  await button(page, 'Salvar plano').click()
}

for (const colorScheme of ['light', 'dark'] as const)
  test(`do match ao realizado, em ${colorScheme}`, async ({ page, browser }, info) => {
    test.slow() // Duas pessoas, do cadastro ao plano.
    const shot = async (on: Page, name: string, fullPage = true) => {
      if (process.env.SHOTS)
        await on.screenshot({
          fullPage,
          path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-${name}.png`,
        })
    }
    const errors = watchErrors(page)
    const { guest, orbit } = await makePair(page, browser)
    await Promise.all([fakeImages(page.context()), fakeImages(guest.context())])
    await Promise.all([page.emulateMedia({ colorScheme }), guest.emulateMedia({ colorScheme })])
    await likeSeasonTwo(page, orbit)
    await likeSeasonTwo(guest, orbit, true)

    // Da comemoração direto ao plano.
    const party = guest.getByRole('dialog', { name: 'Deu match!' })
    const title = await party.getByRole('heading', { level: 3 }).innerText()
    await party.getByRole('link', { name: 'Marcar quando ver' }).click()
    await expect(guest.getByRole('heading', { level: 1, name: title })).toBeVisible()
    await expect(plan(guest).getByText('Sem data', { exact: true })).toBeVisible()
    await expectAccessible(guest)
    const detail = new URL(guest.url()).pathname

    // Campos vazios e passado: o erro aparece e nada é salvo.
    await button(guest, 'Marcar quando ver').click()
    await expect(guest.getByLabel('Data')).toBeFocused()
    await button(guest, 'Salvar plano').click()
    await expect(guest.getByText('Escolha uma data.')).toBeVisible()
    await schedule(guest, '2020-01-01', '20:00')
    await expect(guest.getByText(/a partir de agora/)).toBeVisible()
    await expectAccessible(guest)
    await shot(guest, 'planejar')
    await schedule(guest, `${year}-03-10`, '20:30')
    await expect(plan(guest).getByText('Planejado', { exact: true })).toBeVisible()
    await expect(heading(guest, 'Quando vocês vão ver?')).toBeFocused()
    await expect(plan(guest).locator('time')).toContainText('20:30')

    // Téo abre a tela, e Lia muda o plano enquanto ele preenche.
    await page.goto(detail)
    await expect(plan(page).locator('time')).toContainText('20:30')
    await expect(page.getByText('Lia vê o plano na conversa e também pode mudar.')).toBeVisible()
    await button(page, 'Mudar plano').click()
    await button(guest, 'Mudar plano').click()
    await schedule(guest, `${year}-03-11`, '21:00')
    await expect(plan(guest).locator('time')).toContainText('21:00')
    await schedule(page, `${year}-03-12`, '19:00')
    await expect(page.getByText(/O plano mudou enquanto/)).toBeVisible()
    await expect(plan(page).locator('time')).toContainText('21:00')
    await expect(page.getByLabel('Horário', { exact: true })).toHaveValue('19:00')
    await expectAccessible(page)
    await shot(page, 'conflito')
    await button(page, 'Salvar plano').click()
    await expect(plan(page).locator('time')).toContainText('19:00')
    await expect(page.getByText(/O plano mudou enquanto/)).toHaveCount(0)
    await shot(page, 'detalhe')

    // Na lista, o planejado vem primeiro e os filtros ficam no endereço.
    // O outro match da dupla ainda não foi aberto por ele.
    await link(page, /^Nossos.*1 match novo$/).click()
    await expect(page.getByRole('listitem').first()).toContainText(title)
    await expect(row(page, title).getByText('Planejado')).toBeVisible()
    const favorite = button(page, `Favorito: ${title}`)
    await favorite.click()
    await expect(favorite).toHaveAttribute('aria-pressed', 'true')
    await expectAccessible(page)
    await shot(page, 'nossos-planos')
    await page.getByLabel('Mostrar').selectOption({ label: 'Sem data' })
    await expect(row(page, title)).toHaveCount(0)
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await page.getByLabel('Mostrar').selectOption({ label: 'Realizados' })
    await expect(page.getByText('Nenhum match com este filtro.')).toBeVisible()
    await page.getByLabel('Mostrar').selectOption({ label: 'Favoritos' })
    await expect(page.getByText('Só você vê seus favoritos no app.')).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('Mostrar')).toHaveValue('favoritos')
    await expect(page.getByRole('listitem')).toHaveCount(1)
    // A favorita de Téo não existe para Lia.
    await guest.goto(`/orbitas/${orbit}/nossos?ver=favoritos`)
    await expect(guest.getByText('Nenhum match com este filtro.')).toBeVisible()

    // Realizado, desfeito e desmarcado.
    await link(page, title).click()
    await button(page, 'Marcar como realizado').click()
    await expect(plan(page).getByText('Realizado', { exact: true })).toBeVisible()
    await shot(page, 'realizado')
    await button(page, 'Desfazer realizado').click()
    await expect(plan(page).locator('time')).toContainText('19:00')
    await button(page, 'Desmarcar').click()
    await expect(inDialog(page, 'Manter plano')).toBeFocused()
    await expectAccessible(page)
    await shot(page, 'desmarcar', false)
    await inDialog(page, 'Desmarcar plano').click()
    await expect(plan(page).getByText('Sem data', { exact: true })).toBeVisible()
    await expect(heading(page, 'Quando vocês vão ver?')).toBeFocused()
    expect(errors.filter((error) => !/40[09]/.test(error))).toEqual([])
  })

test('cada pessoa vê a hora no próprio fuso', async ({ page, browser }) => {
  test.slow()
  const { guest, orbit } = await makePair(page, browser)
  await likeSeasonTwo(page, orbit)
  await likeSeasonTwo(guest, orbit, true)
  await guest.goto(`/orbitas/${orbit}/nossos`)
  await link(guest, ONE).click()
  await expect(guest.getByRole('heading', { level: 1, name: ONE })).toBeVisible()
  const path = new URL(guest.url()).pathname
  const state = await guest.context().storageState()
  const seenIn = async (timezoneId: string) => {
    const context = await browser.newContext({ timezoneId, storageState: state })
    await fakeImages(context)
    const tab = await context.newPage()
    const errors = watchErrors(tab)
    await tab.goto(path)
    return { tab, context, errors }
  }

  // Lisboa, no horário de inverno: três horas à frente de Brasília.
  const lisbon = await seenIn('Europe/Lisbon')
  await button(lisbon.tab, 'Marcar quando ver').click()
  await expect(lisbon.tab.getByText(/Europa Ocidental.*no próprio fuso/)).toBeVisible()
  await schedule(lisbon.tab, `${year}-01-20`, '01:00')
  await expect(plan(lisbon.tab).locator('time')).toContainText('01:00')

  const brasilia = await seenIn('America/Sao_Paulo')
  await expect(plan(brasilia.tab).locator('time')).toContainText(/19 de jan.*22:00.*Brasília/)
  await button(brasilia.tab, 'Mudar plano').click()
  await expect(brasilia.tab.getByLabel('Data')).toHaveValue(`${year}-01-19`)
  await expect(brasilia.tab.getByLabel('Horário', { exact: true })).toHaveValue('22:00')
  for (const { context, errors } of [lisbon, brasilia]) {
    expect(errors).toEqual([])
    await context.close()
  }
})

test('mudar o voto avisa que o plano cai, e o realizado fica', async ({ page, browser }, info) => {
  test.slow()
  const { guest, orbit } = await makePair(page, browser)
  await likeSeasonTwo(page, orbit)
  await likeSeasonTwo(guest, orbit, true)
  await guest.goto(`/orbitas/${orbit}/nossos`)
  await link(guest, TWO).click()
  await button(guest, 'Marcar como realizado').click()
  await expect(plan(guest).getByText('Realizado', { exact: true })).toBeVisible()
  await guest.goto(`/orbitas/${orbit}/nossos`)
  await link(guest, ONE).click()

  // O plano nasce com a janela de Téo aberta: o voto não passa sem o segundo aviso.
  await page.goto(`/orbitas/${orbit}/votos`)
  await button(page, `Mudar voto: ${ONE}`).click()
  await expect(page.getByText(/Este episódio é um match/)).toBeVisible()
  await expect(page.getByText(/O plano que vocês marcaram/)).toHaveCount(0)
  await button(guest, 'Marcar quando ver').click()
  await schedule(guest, `${year}-05-02`, '20:00')
  await expect(plan(guest).getByText('Planejado', { exact: true })).toBeVisible()
  await inDialog(page, 'Mudar para Talvez').click()
  await expect(page.getByText(/O plano que vocês marcaram/)).toBeVisible()
  await expectAccessible(page)
  if (process.env.SHOTS)
    await page.screenshot({ path: `${process.env.SHOTS}/${info.project.name}-desfazer-plano.png` })
  await inDialog(page, 'Mudar para Talvez').click()
  await expect(row(page, ONE).getByText('Talvez', { exact: true })).toBeVisible()
  await button(page, `Mudar voto: ${TWO}`).click()
  await expect(page.getByText(/O plano que vocês marcaram/)).toHaveCount(0)
  await inDialog(page, 'Mudar para Talvez').click()
  await expect(row(page, TWO).getByText('Talvez', { exact: true })).toBeVisible()

  await guest.reload()
  await expect(plan(guest).getByText('Este match não está mais ativo.')).toBeVisible()
  await expect(plan(guest).getByRole('button')).toHaveCount(0)
  await expectAccessible(guest)
  await guest.goto(`/orbitas/${orbit}/nossos`)
  await expect(row(guest, TWO).getByText('Realizado')).toBeVisible()
  await expect(row(guest, ONE).getByText('Sem data')).toHaveCount(0)
  await expect(guest.getByText(/mudou|desfez|Téo mudou/)).toHaveCount(0)
})
