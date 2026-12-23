import { expect, test, type Page } from '@playwright/test'
import { FAKE_PORT } from '../support/fake-ably'
import { expectAccessible, watchErrors } from './checks'
import { button, heading, ip, link, makePair } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const row = (page: Page, text: string) => page.locator('.message').filter({ hasText: text })
const nav = (page: Page) => page.getByRole('navigation', { name: 'Áreas do app' })
const ably = async (orbit: string, action: string) =>
  (await fetch(`http://localhost:${FAKE_PORT}/test/orbit:${orbit}/${action}`)).json()
/**
 * Espera as conexões: antes disso, um aviso se perderia e a prova seria outra. Depois de `makePair`,
 * Lia também está em uma tela da órbita.
 */
const listening = (orbit: string, count: number) =>
  expect.poll(() => ably(orbit, 'listeners'), { timeout: 15_000 }).toBe(count)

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
const say = async (page: Page, orbit: string, text: string) =>
  expect(await post(page, orbit, 'messages', { clientId: crypto.randomUUID(), text })).toBe(200)
/** O mesmo que o navegador faz quando a rede volta. */
const networkBack = (page: Page) => page.evaluate(() => dispatchEvent(new Event('online')))
const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS)
    await page.screenshot({ path: `${process.env.SHOTS}/${test.info().project.name}-${name}.png` })
}

test('mensagem, reação, contador, match e plano chegam sem recarregar', async ({
  page: teo,
  browser,
}) => {
  test.slow()
  const errors = watchErrors(teo)
  const { guest: lia, orbit } = await makePair(teo, browser)
  await Promise.all([open(teo, orbit), open(lia, orbit)])
  await listening(orbit, 2)
  await expect(button(teo, 'Buscar novas mensagens')).toHaveCount(0)

  await say(lia, orbit, 'chegou sozinha')
  await expect(row(teo, 'chegou sozinha')).toBeVisible()
  await row(teo, 'chegou sozinha').getByRole('button').click()
  await teo.getByRole('dialog').getByRole('button', { name: 'Amei' }).click()
  await expect(row(lia, 'chegou sozinha').locator('.reaction')).toHaveText(/Amei\s*Téo/)

  // Em outra área, o contador sobe.
  await link(teo, 'Nossos').click()
  await expect(teo).toHaveURL(/nossos$/)
  await say(lia, orbit, 'olha o contador')
  await expect(nav(teo).getByRole('link', { name: /^Chat.*1 nova$/ })).toBeVisible()

  // O match aparece na lista de quem já tinha curtido, sem comemoração (regra 17).
  const deck = await lia.request.get(`/api/orbits/${orbit}/deck?season=2`)
  const { cards } = (await deck.json()) as { cards: { id: string; title: string }[] }
  const { id, title } = cards[0]!
  expect(await post(teo, orbit, 'votes', { itemId: id, value: 'LIKE' })).toBe(200)
  expect(await post(lia, orbit, 'votes', { itemId: id, value: 'LIKE' })).toBe(200)
  await expect(link(teo, title)).toBeVisible()
  await expect(teo.getByRole('dialog')).toHaveCount(0)

  // O plano muda enquanto Téo preenche o dele: o que digitou fica, e nada é sobrescrito calado.
  await teo.goto(`/orbitas/${orbit}/nossos/${id}`)
  await expect(heading(teo, title)).toBeVisible()
  await listening(orbit, 2)
  await button(teo, 'Marcar quando ver').click()
  const year = new Date().getFullYear() + 1
  await teo.getByLabel('Data').fill(`${year}-03-10`)
  await teo.getByLabel('Horário', { exact: true }).fill('21:00')
  const plan = { itemId: id, date: `${year}-01-20`, time: '20:00', timeZone: 'America/Sao_Paulo' }
  expect(await post(lia, orbit, 'plan', { ...plan, revision: null })).toBe(200)
  await expect(teo.getByText(/20 de jan/)).toBeVisible()
  await expect(teo.getByLabel('Data')).toHaveValue(`${year}-03-10`)
  await button(teo, 'Salvar plano').click()
  await expect(teo.getByText(/O plano mudou enquanto/)).toBeVisible()
  await expect(teo.getByText(/20 de jan/)).toBeVisible()
  await shot(teo, 'plano-mudou')
  await button(teo, 'Salvar plano').click()
  await expect(teo.getByText(/10 de mar/)).toBeVisible()
  // O navegador registra a recusa do plano velho, que este teste provoca.
  expect(errors.filter((error) => !error.includes('409'))).toEqual([])
})

test('o que acontece durante a queda aparece ao reconectar, e o voto não gera aviso', async ({
  page: teo,
  browser,
}) => {
  test.slow()
  const { guest: lia, orbit } = await makePair(teo, browser)
  await open(teo, orbit)
  await listening(orbit, 2)
  await ably(orbit, 'cut')
  for (let n = 1; n <= 5; n++) await say(lia, orbit, `durante a queda ${n}.`)
  await expect(teo.getByText(/A atualização automática parou/)).toBeVisible({ timeout: 20_000 })
  // Só depois do aviso: em máquina lenta, a busca da abertura ainda pode trazer as primeiras.
  await say(lia, orbit, 'com tudo parado')
  await teo.waitForTimeout(500)
  await expect(row(teo, 'com tudo parado')).toHaveCount(0)
  await expectAccessible(teo)
  await shot(teo, 'pausada')
  await teo.emulateMedia({ colorScheme: 'dark' })
  await expectAccessible(teo)
  await shot(teo, 'pausada-escuro')
  // Sem o Ably, o app segue pelo botão.
  await teo.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
  await button(teo, 'Buscar novas mensagens').click()
  await expect(row(teo, 'com tudo parado')).toBeVisible()
  await say(lia, orbit, 'a última da queda')

  await ably(orbit, 'restore')
  await networkBack(teo)
  await expect(row(teo, 'a última da queda')).toBeVisible({ timeout: 20_000 })
  await expect(teo.getByText(/A atualização automática parou/)).toHaveCount(0)
  await expect(teo.locator('.message')).toHaveCount(7)

  // Voto secreto: nem um sinal sem conteúdo sai para a outra pessoa.
  const before = await ably(orbit, 'notices')
  const deck = await lia.request.get(`/api/orbits/${orbit}/deck`)
  const { cards } = (await deck.json()) as { cards: { id: string }[] }
  for (const { id } of cards)
    expect(await post(lia, orbit, 'votes', { itemId: id, value: 'LIKE' })).toBe(200)
  await teo.waitForTimeout(500)
  expect(await ably(orbit, 'notices')).toEqual(before)
})

test('quedas repetidas, com os dois escrevendo: nada se perde, repete ou troca de ordem', async ({
  page: teo,
  browser,
}) => {
  test.setTimeout(180_000)
  const { guest: lia, orbit } = await makePair(teo, browser)
  await Promise.all([open(teo, orbit), open(lia, orbit)])
  await listening(orbit, 2)
  const write = async (page: Page, text: string) => {
    await page.getByRole('textbox', { name: 'Mensagem' }).fill(text)
    await button(page, 'Enviar').click()
  }
  let n = 0
  const next = () => `m${++n}.`
  const back = async () => {
    await ably(orbit, 'restore')
    await Promise.all([networkBack(teo), networkBack(lia)])
  }

  // Só os avisos caem: as mensagens continuam indo, cada uma pela sua tela.
  for (let round = 0; round < 3; round++) {
    await ably(orbit, 'cut')
    for (let i = 0; i < 2; i++) {
      await Promise.all([write(teo, next()), write(lia, next())])
      await say(lia, orbit, next())
    }
    await back()
    await say(teo, orbit, next())
  }

  // Téo perde a internet inteira: o que escreve espera na tela, e Lia continua.
  await ably(orbit, 'cut')
  await teo.context().setOffline(true)
  const waiting = [next(), next()]
  for (const text of waiting) await write(teo, text)
  for (let i = 0; i < 3; i++) await write(lia, next())
  const retry = (text: string) => row(teo, text).getByRole('button', { name: 'Tentar de novo' })
  for (const text of waiting) await expect(retry(text)).toBeVisible({ timeout: 30_000 })
  await teo.context().setOffline(false)
  await back()
  // No Firefox, o primeiro pedido logo depois da volta ainda pode falhar. A mensagem continua na tela,
  // com o botão, e a pessoa toca de novo.
  const delivered = (text: string) => row(teo, text).locator('time')
  for (const text of waiting)
    await expect(async () => {
      if (await retry(text).isVisible()) await retry(text).click()
      await expect(delivered(text)).toBeVisible({ timeout: 3_000 })
    }).toPass({ timeout: 30_000 })

  // As duas telas e o servidor contam a mesma história, sem recarregar.
  const server = async () => {
    const reply = await lia.request.get(`/api/orbits/${orbit}/messages`)
    const { messages } = (await reply.json()) as { messages: { text: string }[] }
    return messages.map(({ text }) => text)
  }
  await expect.poll(async () => (await server()).length, { timeout: 20_000 }).toBe(n)
  const truth = await server()
  expect(new Set(truth).size).toBe(n)
  const onScreen = (page: Page) =>
    page
      .locator('.message')
      .evaluateAll((all) => all.map((each) => /m\d+\./.exec(each.textContent!)?.[0]))
  for (const page of [teo, lia])
    await expect.poll(() => onScreen(page), { timeout: 30_000 }).toEqual(truth)
  for (const page of [teo, lia]) {
    await expect(page.getByText(/A atualização automática parou/)).toHaveCount(0, {
      timeout: 20_000,
    })
    await expect(button(page, 'Tentar de novo')).toHaveCount(0)
  }
})

test('quem lê mais acima não é puxado, e um botão leva às novas', async ({
  page: teo,
  browser,
}) => {
  test.slow()
  const { guest: lia, orbit } = await makePair(teo, browser)
  for (let n = 1; n <= 25; n++) await say(lia, orbit, `linha ${n}.`)
  await post(teo, orbit, 'read', { seq: 25 })
  await open(teo, orbit)
  await listening(orbit, 2)
  await expect(row(teo, 'linha 25.')).toBeInViewport()
  await teo.evaluate(() => scrollTo({ top: 200, behavior: 'instant' }))
  const height = await teo.evaluate(() => scrollY)
  await say(lia, orbit, 'uma nova lá embaixo')
  const jump = teo.getByRole('button', { name: '1 nova mensagem' })
  await expect(jump).toBeVisible()
  expect(Math.abs((await teo.evaluate(() => scrollY)) - height)).toBeLessThan(3)
  await shot(teo, 'novas-abaixo')
  await jump.click()
  await expect(row(teo, 'uma nova lá embaixo')).toBeInViewport()
  await expect(jump).toHaveCount(0)

  // O verificador de acessibilidade rola a página até o fim, e isso também dispensa o botão.
  await teo.evaluate(() => scrollTo({ top: 200, behavior: 'instant' }))
  await teo.emulateMedia({ colorScheme: 'dark' })
  await say(lia, orbit, 'mais uma')
  await expect(jump).toBeVisible()
  await shot(teo, 'novas-abaixo-escuro')
  await expectAccessible(teo)
  await expect(jump).toHaveCount(0)
})

test('encerrada a órbita, os avisos param na hora', async ({ page: teo, browser }) => {
  test.slow()
  const { guest: lia, orbit } = await makePair(teo, browser)
  await open(teo, orbit)
  await listening(orbit, 2)
  await say(lia, orbit, 'antes do fim')
  await expect(row(teo, 'antes do fim')).toBeVisible()
  const before = await ably(orbit, 'notices')
  expect(await post(lia, orbit, 'end', {})).toBe(200)
  expect(await post(lia, orbit, 'messages', { clientId: crypto.randomUUID(), text: 'x' })).toBe(404)
  await teo.waitForTimeout(500)
  expect(await ably(orbit, 'notices')).toEqual(before)
  expect(await post(teo, orbit, 'live', {})).toBe(404)
})

test('uma atualização que saiu antes do voto não desfaz o voto na tela', async ({
  page: teo,
  browser,
}) => {
  test.slow()
  const { guest: lia, orbit } = await makePair(teo, browser)
  const deck = await teo.request.get(`/api/orbits/${orbit}/deck?season=2`)
  const { cards } = (await deck.json()) as { cards: { id: string; title: string }[] }
  const { id, title } = cards[0]!
  await teo.goto(`/orbitas/${orbit}`)
  await post(teo, orbit, 'votes', { itemId: id, value: 'LIKE' })
  await teo.goto(`/orbitas/${orbit}/votos`)
  await expect(heading(teo, title)).toBeVisible()
  await listening(orbit, 2)
  await teo.waitForLoadState('networkidle')

  // A resposta sai do servidor com o voto antigo e só chega depois do novo.
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  let left = () => {}
  const stale = new Promise<void>((resolve) => (left = resolve))
  await teo.route('**/votos*', async (route) => {
    const response = await route.fetch()
    left()
    await held
    await route.fulfill({ response })
  })
  await say(lia, orbit, 'um aviso qualquer')
  await stale
  await button(teo, `Mudar voto: ${title}`).click()
  await button(teo, 'Mudar para Talvez').click()
  const vote = teo.getByRole('listitem').filter({ hasText: title })
  await expect(vote.getByText('Talvez', { exact: true })).toBeVisible()
  const arrived = teo.waitForResponse((response) => response.url().includes('/votos'))
  release()
  await arrived
  await teo.waitForTimeout(500)
  await expect(vote.getByText('Talvez', { exact: true })).toBeVisible()
})
