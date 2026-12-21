import { expect, type Page } from '@playwright/test'
import { totp } from '../support/totp'
import { button, heading, PASSWORD, password } from './journey'

/** Liga o segundo fator pela tela de Segurança e devolve o endereço do código. */
export async function turnOnTwoFactor(page: Page) {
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

/** Passa pela porta do painel com o código do autenticador. */
export async function enterPanel(page: Page, uri: string) {
  await page.goto('/admin')
  await page.getByLabel('Código de 6 dígitos').fill(totp(uri))
  await button(page, 'Entrar no painel').click()
  await expect(heading(page, 'Painel')).toBeVisible()
}
