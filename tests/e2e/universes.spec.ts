import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, watchErrors } from './checks'
import { button, heading, ip, link, makePair } from './journey'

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
  await link(teo, 'Universos da órbita').click()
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
    await who.getByLabel('Universo').selectOption({ label: 'Restaurantes' })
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
