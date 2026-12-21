import { expect, test, type Page } from '@playwright/test'
import { grantRole } from '../support/staff'
import { totp } from '../support/totp'
import { expectAccessible, watchErrors } from './checks'
import { button, heading, ip, link, otherDevice, PASSWORD, password, register } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

/** Liga o segundo fator pela tela de Segurança e devolve o endereço do código. */
async function turnOnTwoFactor(page: Page) {
  await page.goto('/voce/seguranca')
  await button(page, 'Ativar duas etapas').click()
  await password(page, 'Senha atual').fill(PASSWORD)
  await button(page, 'Continuar').click()
  const uri = (await page.getByRole('link', { name: /Abrir no aplicativo/ }).getAttribute('href'))!
  await page.getByLabel('Código de 6 dígitos').fill(totp(uri))
  await button(page, 'Confirmar código').click()
  await button(page, 'Já guardei').click()
  await expect(page.getByText(/Ativada/)).toBeVisible()
  return uri
}

const SCREENS = ['/admin', '/admin/papeis', '/admin/registro']

test('sem papel ou sem segundo fator, o painel não existe', async ({ page }) => {
  const email = await register(page)
  for (const path of SCREENS) expect((await page.request.get(path)).status(), path).toBe(404)
  await grantRole(email, 'ADMINISTRATION')
  for (const path of SCREENS) expect((await page.request.get(path)).status(), path).toBe(404)
})

test('da porta ao registro: código, papéis e o que ficou anotado', async ({ page, browser }) => {
  test.slow()
  const errors = watchErrors(page)
  const other = await otherDevice(browser)
  const teoEmail = await register(other, { name: 'Téo' })
  await other.context().close()
  const email = await register(page)
  const uri = await turnOnTwoFactor(page)
  await grantRole(email, 'ADMINISTRATION')

  // Com papel e segundo fator, todas as telas mostram só a porta.
  for (const path of SCREENS) {
    await page.goto(path)
    await expect(heading(page, 'Confirme que é você')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Seções do painel' })).not.toContainText(
      'Papéis',
    )
  }
  await expectAccessible(page)
  await page.goto('/admin')
  await page.getByLabel('Código de 6 dígitos').fill('000000')
  await button(page, 'Entrar no painel').click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('código')
  await page.getByLabel('Código de 6 dígitos').fill(totp(uri))
  await button(page, 'Entrar no painel').click()
  await expect(heading(page, 'Painel')).toBeVisible()
  await expect(page.getByText('Seus papéis: Administração.')).toBeVisible()
  await expectAccessible(page)

  await link(page, /^Papéis/)
    .first()
    .click()
  await expect(heading(page, 'Papéis')).toBeVisible()
  await expectAccessible(page)
  // Só pelo teclado.
  await page.getByLabel('E-mail da conta').fill(teoEmail)
  await page.getByLabel('Papel', { exact: true }).selectOption({ label: 'Moderação' })
  await page.getByLabel('Dar o papel').check()
  await page.getByLabel('Motivo').fill('atender as denúncias do teste')
  await page.getByLabel('Motivo').press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Mudança registrada.')).toBeVisible()
  await expect(
    page.getByRole('main').getByRole('listitem').filter({ hasText: teoEmail }),
  ).toContainText('Segundo fator desligado')
  // O próprio papel não muda.
  await page.getByLabel('E-mail da conta').fill(email)
  await page.getByLabel('Tirar o papel').check()
  await page.getByLabel('Motivo').fill('tentando tirar o meu')
  await button(page, 'Registrar mudança').click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Ninguém muda os próprios papéis',
  )

  await page
    .getByRole('navigation', { name: 'Seções do painel' })
    .getByRole('link', { name: 'Registro' })
    .click()
  await expect(heading(page, 'Registro')).toBeVisible()
  // O registro é de todos: os outros testes também escrevem nele.
  const entries = page.getByRole('main').getByRole('listitem').filter({ hasText: email })
  await expect(entries.nth(0)).toContainText('Papel retirado')
  await expect(entries.nth(0)).toContainText('Recusado')
  await expect(entries.nth(1)).toContainText('Papel dado')
  await expect(entries.nth(1)).toContainText('Motivo: atender as denúncias do teste')
  await expect(entries.nth(2)).toContainText('Entrada no painel')
  await expect(entries.nth(3)).toContainText('código errado')
  await expectAccessible(page)
  // Só as duas recusas feitas de propósito: o código errado e o próprio papel.
  expect(errors).toEqual([
    'Failed to load resource: the server responded with a status of 400 (Bad Request)',
    'Failed to load resource: the server responded with a status of 422 (Unprocessable Entity)',
  ])
})
