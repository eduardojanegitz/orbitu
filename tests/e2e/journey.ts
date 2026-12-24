import { randomInt } from 'node:crypto'
import { expect, type Browser, type Page } from '@playwright/test'
import { fakeImages } from '../support/images'
import { startIn } from '../support/choice'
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

/**
 * Fora do Chromium, abrir um endereço logo depois de tocar em um link pode ser interrompido pela
 * troca de tela que o toque pediu. Como uma pessoa faria, abre de novo.
 */
function insist(page: Page) {
  const { goto, reload } = page
  const again = async <T>(open: () => Promise<T>, left = 2): Promise<T> =>
    open().catch(async (error: Error) => {
      if (!left || !/interrupted by another|NS_BINDING_ABORTED/.test(error.message)) throw error
      // Um teste pode estar segurando os scripts: aí a rede nunca para, e a nova tentativa decide.
      await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {})
      // A tela interrompida diz que está parada antes de a troca acabar.
      await page.waitForTimeout(500)
      return again(open, left - 1)
    })
  page.goto = (...args) => again(() => goto.apply(page, args))
  page.reload = (...args) => again(() => reload.apply(page, args))
}

export async function signUp(page: Page, email: string, name = 'Lia') {
  insist(page)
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

export const link = (page: Page, name: string | RegExp) =>
  page.getByRole('link', { name, exact: true })

/** Em Descobrir: o nome do universo abre a tela de escolha, e o card escolhido volta ao baralho. */
export async function switchTo(page: Page, universe: string) {
  await page.getByRole('link', { name: /trocar de universo$/ }).click()
  await page.getByRole('button', { name: new RegExp(`^${universe}`) }).click()
  await expect(page).toHaveURL(/\/descobrir$/)
}

const orbitOf = (page: Page) => new URL(page.url()).pathname.split('/')[2]!

export async function createOrbit(page: Page, nickname = 'Meu bem') {
  await page.goto('/orbitas/nova')
  await page.getByLabel('Amizade').check()
  await page.getByLabel('Como você chama essa pessoa?').fill(nickname)
  await button(page, 'Criar e convidar').click()
  await expect(heading(page, `Convide ${nickname}`)).toBeVisible()
  await startIn(orbitOf(page))
}

/** O mesmo link que o botão "Copiar link" entrega. */
export async function inviteLink(page: Page) {
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => void (document.title = text) },
    }),
  )
  await button(page, 'Copiar link').click()
  await expect(page.getByText('Link copiado.')).toBeVisible()
  return page.title()
}

const moment = (page: Page) => page.locator('dialog.moment')

/** O aviso de conquista cobre a tela. Quem testa outra coisa o fecha, como uma pessoa faria. */
export const skipMoments = (page: Page) =>
  page.addLocatorHandler(moment(page), (dialog) =>
    dialog.getByRole('button', { name: 'Continuar' }).click(),
  )
export const keepMoments = (page: Page) => page.removeLocatorHandler(moment(page))

/**
 * Com a máquina carregada, o toque pode chegar antes de o JavaScript ligar o botão, e se perde.
 * Como uma pessoa faria, toca de novo. Aceitar duas vezes não tem efeito extra.
 */
export async function acceptInvite(guest: Page, inviter: string) {
  await skipMoments(guest)
  await expect(async () => {
    const accept = button(guest, 'Aceitar convite')
    if (await accept.isVisible()) await accept.click({ timeout: 1000 })
    await expect(heading(guest, `Você e ${inviter}`)).toBeVisible({ timeout: 3000 })
  }).toPass({ timeout: 20_000 })
  await startIn(orbitOf(guest))
}

/**
 * Ao abrir um endereço, o conteúdo chega em um bloco oculto e é encaixado em até 150 ms. Nesse
 * instante ele pode existir duas vezes no HTML, e só uma é visível.
 */
function waitForContent(page: Page) {
  const settled = () => expect(page.locator('div[hidden][id^="S:"]')).toHaveCount(0)
  const { goto, reload } = page
  page.goto = async (...args) => {
    const response = await goto.apply(page, args)
    await settled()
    return response
  }
  page.reload = async (...args) => {
    const response = await reload.apply(page, args)
    await settled()
    return response
  }
}

/** Duas contas na mesma órbita. Devolve a página da outra pessoa e o id da órbita. */
export async function makePair(page: Page, browser: Browser) {
  await skipMoments(page)
  await register(page, { name: 'Téo' })
  await createOrbit(page)
  const url = await inviteLink(page)
  const guest = await otherDevice(browser)
  await Promise.all([fakeImages(page.context()), fakeImages(guest.context())])
  waitForContent(page)
  waitForContent(guest)
  await guest.goto(url)
  await link(guest, 'Criar conta e continuar').waitFor()
  await register(guest, { name: 'Lia', destination: '/convite/aceitar' })
  await acceptInvite(guest, 'Téo')
  return { guest, orbit: orbitOf(guest) }
}

/** A comemoração que a pessoa que completou o par vê. Fecha e segue. */
export async function celebrate(page: Page, title: string, other: string) {
  const party = page.getByRole('dialog', { name: 'Deu match!' })
  await expect(party.getByRole('heading', { name: title })).toBeVisible()
  await expect(party.getByText(`Você e ${other} querem ver este episódio.`)).toBeVisible()
  await party.getByRole('button', { name: 'Continuar' }).click()
  await expect(party.getByRole('heading', { name: title })).toHaveCount(0)
}
