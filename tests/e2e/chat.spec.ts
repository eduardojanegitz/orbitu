import { expect, test, type Page } from '@playwright/test'
import { fakeImages } from '../support/images'
import { expectAccessible, watchErrors } from './checks'
import { button, createOrbit, heading, ip, link, makePair, register } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const field = (page: Page) => page.getByRole('textbox', { name: 'Mensagem' })
const row = (page: Page, text: string) => page.locator('.message').filter({ hasText: text })
const dialog = (page: Page) => page.getByRole('dialog')
const nav = (page: Page) => page.getByRole('navigation', { name: 'Áreas do app' })

async function say(page: Page, text: string) {
  await field(page).fill(text)
  await button(page, 'Enviar').click()
  await expect(row(page, text).locator('time')).toBeVisible()
}
const open = async (page: Page, orbit: string) => {
  await page.goto(`/orbitas/${orbit}/chat`)
  await expect(heading(page, 'Conversa')).toBeVisible()
}
const post = (page: Page, orbit: string, action: string, body: object) =>
  page.evaluate(
    async ([path, body]) =>
      (
        await fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        })
      ).status,
    [`/api/orbits/${orbit}/${action}`, JSON.stringify(body)] as const,
  )

for (const colorScheme of ['light', 'dark'] as const)
  test(`da primeira mensagem à denúncia, em ${colorScheme}`, async ({ page, browser }, info) => {
    test.slow() // Duas pessoas, do cadastro à conversa.
    const shot = async (on: Page, name: string, fullPage = false) => {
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

    await open(page, orbit)
    await expect(page.getByText('Nenhuma mensagem ainda. Que tal um oi para Lia?')).toBeVisible()
    await expectAccessible(page)
    await shot(page, 'vazia')

    // Texto nunca vira HTML.
    await say(page, '<b>Oi</b>, Lia! <img src=x onerror=alert(1)>')
    await expect(page.locator('.bubble b, .bubble img')).toHaveCount(0)
    await say(page, 'Sexta, com pipoca? 🍿')

    // Lia vê que há novidade antes de abrir.
    await guest.goto(`/orbitas/${orbit}/nossos`)
    await expect(nav(guest).getByRole('link', { name: /^Chat.*2 novas$/ })).toBeVisible()
    await shot(guest, 'nao-lidas')
    await guest.goto('/orbitas')
    await expect(guest.getByText('2 novas na conversa')).toBeVisible()
    await open(guest, orbit)
    await expect(guest.getByText('Novas mensagens', { exact: true })).toBeVisible()
    await expect(nav(guest).getByRole('link', { name: 'Chat', exact: true })).toBeVisible()
    await link(guest, 'Nossos').click()
    await expect(guest).toHaveURL(/nossos$/)
    await expect(nav(guest).getByText(/nova/)).toHaveCount(0)

    // Match e plano entram como cards.
    const { cards } = (await (
      await guest.request.get(`/api/orbits/${orbit}/deck?season=2`)
    ).json()) as { cards: { id: string; title: string }[] }
    const card = cards[0]!
    const vote = { itemId: card.id, value: 'LIKE' }
    expect(await post(guest, orbit, 'votes', vote)).toBe(200)
    expect(await post(page, orbit, 'votes', vote)).toBe(200)
    const date = `${new Date().getFullYear() + 1}-01-20`
    const plan = { itemId: card.id, time: '20:00', timeZone: 'America/Sao_Paulo' }
    expect(await post(page, orbit, 'plan', { ...plan, date, revision: null })).toBe(200)

    await open(guest, orbit)
    const match = guest.locator('.chat-card.match')
    await expect(match.getByText('Deu match!')).toBeVisible()
    await expect(match.getByText('Planejado')).toBeVisible()
    await expect(guest.getByText('Téo marcou um plano')).toBeVisible()
    await say(guest, 'Pipoca doce ou nada feito')

    // Reagir pelo teclado, e o foco volta à mensagem.
    const invite = row(guest, 'com pipoca?')
    await invite.getByRole('button', { name: /^Opções da mensagem de Téo/ }).press('Enter')
    await expectAccessible(guest)
    await shot(guest, 'reagir')
    await dialog(guest).getByRole('button', { name: 'Amei' }).press('Enter')
    await expect(invite.locator('.reaction')).toHaveText(/Amei\s*Você/)
    await expect(invite).toBeFocused()
    await expectAccessible(guest)
    await shot(guest, 'conversa', true)

    // Apagar pede confirmação e vale para os dois.
    await expect(row(page, 'com pipoca?').locator('.reaction')).toHaveText(/Amei\s*Lia/)
    await row(page, 'com pipoca?').getByRole('button').click()
    await dialog(page).getByRole('button', { name: 'Apagar mensagem' }).click()
    await expect(dialog(page).getByRole('button', { name: 'Manter mensagem' })).toBeFocused()
    await dialog(page).getByRole('button', { name: 'Apagar', exact: true }).click()
    await expect(row(page, 'Mensagem apagada')).toBeVisible()
    await expect(row(page, 'com pipoca?')).toHaveCount(0)
    await shot(page, 'apagada')
    await expect(row(guest, 'Mensagem apagada')).toBeVisible()

    // Do detalhe do match ao card dele.
    await guest.goto(`/orbitas/${orbit}/nossos/${card.id}`)
    await link(guest, 'Ver na conversa').click()
    await expect(guest.locator('.message').filter({ has: match })).toBeFocused()
    await match.getByRole('link').click()
    await expect(heading(guest, card.title)).toBeVisible()

    // Desfeito: o mesmo card, sem mensagem nova.
    const undo = { ...vote, value: 'MAYBE', endMatch: true, endPlan: true }
    expect(await post(page, orbit, 'votes', undo)).toBe(200)
    await open(guest, orbit)
    await expect(match.getByText('Este match não está mais ativo.')).toBeVisible()
    await expect(guest.locator('.message')).toHaveCount(5)
    await expectAccessible(guest)
    await shot(guest, 'inativo', true)

    // Denunciar já leva a mensagem marcada.
    await row(guest, 'Oi').getByRole('button').click()
    await dialog(guest).getByRole('link', { name: 'Denunciar' }).click()
    await expect(guest.getByRole('checkbox', { name: /Oi/ })).toBeChecked()
    await guest.getByLabel('Outro motivo').check()
    await expectAccessible(guest)
    await shot(guest, 'denunciar', true)
    await button(guest, 'Enviar denúncia').click()
    await expect(heading(guest, 'Denúncia registrada')).toBeVisible()
    expect(errors).toEqual([])
  })

test('sem conexão, a mensagem espera e o reenvio não duplica', async ({ page, browser }) => {
  test.slow()
  const { guest, orbit } = await makePair(page, browser)
  await open(page, orbit)
  // Chega ao servidor, mas a resposta se perde.
  await page.route('**/messages', async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    await route.fetch()
    await route.abort()
  })
  await field(page).fill('chegou ou não?')
  await button(page, 'Enviar').click()
  const message = row(page, 'chegou ou não?')
  // A busca seguinte já traz a mensagem: ela não fica como falha nem aparece duas vezes.
  await expect(message.locator('time')).toBeVisible()
  await expect(message).toHaveCount(1)

  // Nada chega: fica na tela, com a opção de tentar de novo.
  await page.unrouteAll({ behavior: 'wait' })
  await page.route('**/messages*', (route) => route.abort())
  await field(page).fill('na terceira vai')
  await button(page, 'Enviar').click()
  const lost = row(page, 'na terceira vai')
  await expect(lost.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
  await expectAccessible(page)
  // Trocar de área não perde o que ainda não saiu.
  await link(page, 'Nossos').click()
  await expect(page).toHaveURL(/nossos$/)
  await link(page, 'Chat').click()
  await expect(lost.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
  await page.unrouteAll({ behavior: 'wait' })
  await lost.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(lost.locator('time')).toBeVisible()
  await expect(lost).toHaveCount(1)
  await open(guest, orbit)
  await expect(guest.locator('.message')).toHaveCount(2)
})

test('conversa longa: abre no fim e busca as anteriores sem pular', async ({ page, browser }) => {
  test.slow()
  const { orbit } = await makePair(page, browser)
  for (let n = 1; n <= 35; n++)
    expect(
      await post(page, orbit, 'messages', { clientId: crypto.randomUUID(), text: `linha ${n}.` }),
    ).toBe(200)
  // Já lidas: a conversa abre no fim, só com as últimas.
  expect(await post(page, orbit, 'read', { seq: 35 })).toBe(200)
  await open(page, orbit)
  await expect(row(page, 'linha 35.')).toBeInViewport()
  // O campo fica visível, sem cobrir a última mensagem, em qualquer altura da conversa.
  const uncovered = await row(page, 'linha 35.').evaluate(
    (el) =>
      document.querySelector('.composer')!.getBoundingClientRect().top -
      el.getBoundingClientRect().bottom,
  )
  expect(uncovered).toBeGreaterThan(0)
  await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' }))
  await expect(button(page, 'Enviar')).toBeInViewport({ ratio: 1 })
  const gap = await page.evaluate(() => {
    const { bottom } = document.querySelector('.composer')!.getBoundingClientRect()
    const nav = document.querySelector('.nav-orbit')!
    return getComputedStyle(nav).flexDirection === 'column'
      ? innerHeight - bottom
      : nav.getBoundingClientRect().top - bottom
  })
  expect(Math.abs(gap)).toBeLessThan(2)
  // Nem sobe ao chegar ao fim: um toque em "Enviar" dado durante a rolagem cairia fora do botão.
  const composerTop = (top: number) =>
    page.evaluate((top) => {
      scrollTo({ top, behavior: 'instant' })
      return document.querySelector('.composer')!.getBoundingClientRect().top
    }, top)
  const [middle, end] = [await composerTop(300), await composerTop(1e6)]
  expect(Math.abs(end - middle)).toBeLessThan(2)
  await composerTop(300)
  await expect(page.locator('.message')).toHaveCount(30)
  const older = button(page, 'Ver mensagens anteriores')
  await older.scrollIntoViewIfNeeded()
  const top = () => row(page, 'linha 6.').evaluate((el) => el.getBoundingClientRect().top)
  const before = await top()
  await older.click()
  await expect(page.locator('.message')).toHaveCount(35)
  await expect(older).toHaveCount(0)
  // O botão saiu de cima da lista; a mensagem fica praticamente onde estava.
  expect(Math.abs((await top()) - before)).toBeLessThan(80)
  await expect(row(page, 'linha 6.')).toBeFocused()

  // Enter envia com mouse e teclado; Shift+Enter quebra a linha.
  if (await page.evaluate(() => matchMedia('(pointer: fine)').matches)) {
    await field(page).fill('com teclado')
    await field(page).press('Shift+Enter')
    await field(page).pressSequentially('e duas linhas')
    await field(page).press('Enter')
    await expect(row(page, 'com teclado').locator('time')).toBeVisible()
    await expect(row(page, 'com teclado')).toContainText('com teclado\ne duas linhas')
  }
  await field(page).fill('a'.repeat(2001))
  await expect(page.getByText('Passou 1 caractere do limite.')).toBeVisible()
  await button(page, 'Enviar').click()
  await expect(field(page)).toHaveValue('a'.repeat(2001))
})

test('depois do fim, denunciar e bloquear continuam possíveis', async ({ page, browser }) => {
  test.slow()
  const { guest, orbit } = await makePair(page, browser)
  await open(page, orbit)
  await say(page, 'algo que ofende')
  expect(await post(page, orbit, 'end', {})).toBe(200)
  await guest.goto(`/orbitas/${orbit}/chat`)
  await expect(guest.getByText('algo que ofende')).toHaveCount(0)

  await guest.goto('/orbitas')
  await link(guest, /^Órbitas encerradas/).click()
  await expect(heading(guest, 'Você e Téo')).toBeVisible()
  await expectAccessible(guest)
  await link(guest, 'Denunciar Téo').click()
  await guest.getByLabel('Assédio ou ameaça').check()
  await guest.getByRole('checkbox', { name: /algo que ofende/ }).check()
  await expectAccessible(guest)
  await button(guest, 'Enviar denúncia').click()
  await expect(heading(guest, 'Denúncia registrada')).toBeVisible()
  await button(guest, 'Bloquear Téo').click()
  await dialog(guest).getByRole('button', { name: 'Bloquear', exact: true }).click()
  await expect(guest).toHaveURL('/orbitas')
  await link(guest, /^Órbitas encerradas/).click()
  await expect(guest.getByText('Bloqueio ativado.', { exact: true }).first()).toBeVisible()
  await expect(button(guest, 'Bloquear Téo')).toHaveCount(0)
})

test('antes do aceite, a conversa explica o que falta', async ({ page }) => {
  await register(page, { name: 'Téo' })
  await createOrbit(page)
  await page.goto(`${new URL(page.url()).pathname}/chat`)
  await expect(page.getByText('A conversa começa quando o convite for aceito.')).toBeVisible()
  await expectAccessible(page)
  await link(page, 'Ver convite').click()
  await expect(heading(page, 'Convide Meu bem')).toBeVisible()
})

test('a conversa que se atualiza sem novidade não tira do lugar quem lê perto do fim', async ({
  page,
  browser,
}) => {
  const { orbit } = await makePair(page, browser)
  for (let n = 1; n <= 20; n++)
    await post(page, orbit, 'messages', { clientId: crypto.randomUUID(), text: `linha ${n}.` })
  // A atualização de quem acabou de abrir chega atrasada, com a pessoa já lendo.
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/messages?*', async (route) => {
    await held
    await route.continue()
  })
  await open(page, orbit)
  await expect(row(page, 'linha 20.')).toBeInViewport()
  const place = () => page.evaluate(() => Math.round(scrollY))
  const end = await place()
  await page.evaluate(() => scrollBy({ top: -120, behavior: 'instant' }))
  await expect.poll(place).toBe(end - 120)
  const refreshed = page.waitForResponse('**/messages?*')
  release()
  await (await refreshed).finished()
  await page.waitForTimeout(800) // Tempo de uma rolagem indevida acontecer.
  expect(await place()).toBe(end - 120)
})
