import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { waitForMail } from '../support/mail'
import { expectAccessible, watchErrors } from './checks'
import { button, heading, ip, password, PASSWORD, register, signIn } from './journey'

const shot = async (page: import('@playwright/test').Page, name: string, project: string) => {
  if (process.env.SHOTS)
    await page.screenshot({ path: `${process.env.SHOTS}/${project}-${name}.png`, fullPage: true })
}

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

test('baixa os próprios dados em Segurança', async ({ page }) => {
  const errors = watchErrors(page)
  const email = await register(page)
  await page.goto('/voce/seguranca')
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Baixar meus dados' }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^orbitu-meus-dados-\d{4}-\d{2}-\d{2}\.json$/)
  const data = JSON.parse(await readFile((await download.path())!, 'utf8'))
  expect(data.account.email).toBe(email)
  await expect(page).toHaveURL('/voce/seguranca')
  expect(errors).toEqual([])
})

for (const colorScheme of ['light', 'dark'] as const)
  test(`exclui a conta com a senha, em ${colorScheme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme })
    const errors = watchErrors(page)
    const email = await register(page)
    await page.goto('/voce/seguranca')
    await page.getByRole('link', { name: 'Excluir minha conta' }).click()
    await expect(heading(page, 'Excluir sua conta')).toBeVisible()
    await expectAccessible(page)
    await shot(page, `${colorScheme}-excluir`, info.project.name)

    await password(page, 'Senha atual').fill('não é a senha')
    await button(page, 'Excluir conta').click()
    await expect(page.getByText('A senha está incorreta.')).toBeVisible()
    await expectAccessible(page)

    await password(page, 'Senha atual').fill(PASSWORD)
    await button(page, 'Excluir conta').click()
    await expect(heading(page, 'Sua conta foi excluída')).toBeVisible()
    await expect(page).toHaveURL('/conta-excluida')
    await expectAccessible(page)
    await shot(page, `${colorScheme}-excluida`, info.project.name)
    await waitForMail(email, /foi excluída/)

    await page.goto('/voce')
    await expect(page).toHaveURL('/entrar')
    await signIn(page, email)
    await expect(page.getByText('E-mail ou senha incorretos.')).toBeVisible()
    expect(errors.filter((error) => !/status of 40[01]/.test(error))).toEqual([])
  })

test('manter a conta volta para Segurança', async ({ page }) => {
  await register(page)
  await page.goto('/voce/seguranca/excluir')
  await page.getByRole('link', { name: 'Manter conta' }).click()
  await expect(page).toHaveURL('/voce/seguranca')
})
