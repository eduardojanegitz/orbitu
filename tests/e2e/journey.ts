import { randomInt } from 'node:crypto'
import { expect, type Browser, type Page } from '@playwright/test'
import { linkIn, waitForMail } from '../support/mail'

export const PASSWORD = 'uma senha bem comprida'
export const NEW_PASSWORD = 'outra senha bem comprida'
export const newEmail = () => `pessoa-${crypto.randomUUID()}@example.com`
export const ip = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`

export const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true })
export const heading = (page: Page, name: string) => page.getByRole('heading', { name })
export const password = (page: Page, label = 'Senha') =>
  page.getByRole('textbox', { name: label, exact: true })

export async function signUp(page: Page, email: string, name = 'Lia') {
  await page.goto('/cadastro')
  await page.getByLabel('Nome de exibição').fill(name)
  await page.getByLabel('E-mail').fill(email)
  await password(page).fill(PASSWORD)
  await page.getByLabel('Tenho 18 anos ou mais').check()
  await page.getByLabel(/Li e aceito/).check()
  await button(page, 'Criar conta').click()
  await expect(heading(page, 'Confira seu e-mail')).toBeFocused()
}

/** Cadastra, confirma e entra. Sem convite aberto, a chegada é o treino, que aqui é deixado de lado. */
export async function register(
  page: Page,
  { email = newEmail(), name = 'Lia', destination = '/treino' } = {},
) {
  await signUp(page, email, name)
  await page.goto(linkIn(await waitForMail(email, /Confirme/)))
  await password(page).fill(PASSWORD)
  await button(page, 'Confirmar e entrar').click()
  await expect(page).toHaveURL(destination)
  if (destination === '/treino') await page.goto('/orbitas')
  return email
}

export async function signIn(page: Page, email: string, secret = PASSWORD) {
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill(email)
  await password(page).fill(secret)
  await button(page, 'Entrar').click()
}

export async function otherDevice(browser: Browser) {
  const context = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': ip() } })
  return context.newPage()
}
