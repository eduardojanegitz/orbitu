import { expect, test, type Page } from '@playwright/test'
import { createClient, type InboundMessage } from '@ably/pubsub-device'
import { button, heading, ip, makePair } from '../e2e/journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const API = 'https://main.realtime.ably.net'
const row = (page: Page, text: string) => page.locator('.message').filter({ hasText: text })
const post = (page: Page, orbit: string, action: string, body: object = {}) =>
  page.evaluate(
    async ([path, body]) => {
      const headers = { 'content-type': 'application/json' }
      const response = await fetch(path, { method: 'POST', headers, body })
      return { status: response.status, data: await response.json() }
    },
    [`/api/orbits/${orbit}/${action}`, JSON.stringify(body)] as const,
  )
const say = async (page: Page, orbit: string, text: string) =>
  expect(
    (await post(page, orbit, 'messages', { clientId: crypto.randomUUID(), text })).status,
  ).toBe(200)
/** Ouve o canal com o token da pessoa, por fora do app. */
async function eavesdrop(token: string, channel: string) {
  const client = createClient({ token, logLevel: 0 })
  const heard: InboundMessage[] = []
  await client.channels
    .get(channel, { modes: ['MESSAGE_SUBSCRIBE'] })
    .subscribe((message) => void heard.push(message))
  return { heard, client }
}

test('entrega, queda, limites do token e encerramento no serviço real', async ({
  page: teo,
  browser,
}) => {
  const blocked: string[] = []
  teo.on('console', (message) => {
    if (/Content Security Policy/i.test(message.text())) blocked.push(message.text())
  })
  const { guest: lia, orbit } = await makePair(teo, browser)
  const attached = teo.waitForEvent('websocket', (socket) => socket.url().includes('ably'))
  await teo.goto(`/orbitas/${orbit}/chat`)
  await expect(heading(teo, 'Conversa')).toBeVisible()
  const socket = await attached
  expect(new URL(socket.url()).hostname).toBe('main.realtime.ably.net')
  const { data } = await post(teo, orbit, 'live')
  const { token, channel } = data as { token: string; channel: string }
  const { heard, client } = await eavesdrop(token, channel)

  await test.step('mensagens chegam sozinhas', async () => {
    const times: number[] = []
    for (let n = 1; n <= 5; n++) {
      const start = Date.now()
      await say(lia, orbit, `ao vivo ${n}.`)
      await expect(row(teo, `ao vivo ${n}.`)).toBeVisible({ timeout: 15_000 })
      times.push(Date.now() - start)
    }
    console.log(`Do envio à tela da outra pessoa, em ms: ${times.join(', ')}`)
    await expect(button(teo, 'Buscar novas mensagens')).toHaveCount(0)
  })

  await test.step('o aviso não leva conteúdo nem autor', async () => {
    await expect.poll(() => heard.length).toBe(5)
    for (const { name, data, clientId, extras } of heard)
      expect({ name, data, clientId, extras }).toEqual({
        name: 'changed',
        data: undefined,
        clientId: undefined,
        extras: undefined,
      })
  })

  await test.step('voto secreto e leitura não geram aviso', async () => {
    const deck = await lia.request.get(`/api/orbits/${orbit}/deck`)
    const { cards } = (await deck.json()) as { cards: { id: string }[] }
    for (const { id } of cards)
      expect((await post(lia, orbit, 'votes', { itemId: id, value: 'LIKE' })).status).toBe(200)
    expect((await post(lia, orbit, 'read', { seq: 1 })).status).toBe(200)
    await teo.waitForTimeout(3000)
    expect(heard).toHaveLength(5)
  })

  await test.step('o que acontece sem rede aparece ao reconectar', async () => {
    await teo.context().setOffline(true)
    await expect(teo.getByText(/A atualização automática parou/)).toBeVisible({ timeout: 120_000 })
    for (let n = 1; n <= 5; n++) await say(lia, orbit, `sem rede ${n}.`)
    await expect(row(teo, 'sem rede 1.')).toHaveCount(0)
    await teo.context().setOffline(false)
    const start = Date.now()
    await expect(row(teo, 'sem rede 5.')).toBeVisible({ timeout: 60_000 })
    console.log(`Da volta da rede à tela em dia: ${Date.now() - start} ms`)
    await expect(teo.locator('.message')).toHaveCount(10)
    await expect(teo.getByText(/A atualização automática parou/)).toHaveCount(0)
  })

  await test.step('o token não publica, não lê histórico nem outro canal', async () => {
    const headers = { Authorization: `Bearer ${token}`, 'content-type': 'application/json' }
    const ask = async (name: string, path: string, body?: object) =>
      (
        await fetch(`${API}/channels/${encodeURIComponent(name)}/${path}`, {
          method: body ? 'POST' : 'GET',
          headers,
          body: body && JSON.stringify(body),
        })
      ).status
    expect(await ask(channel, 'messages', { name: 'falso' })).toBe(401)
    expect(await ask(channel, 'messages')).toBe(401)
    expect(await ask(channel, 'presence')).toBe(401)
    const other = `orbit:${crypto.randomUUID()}`
    expect(await ask(other, 'messages', { name: 'falso' })).toBe(401)
    await expect(client.channels.get(other).attach()).rejects.toMatchObject({ statusCode: 401 })
  })

  await test.step('encerrada, nada mais sai, mesmo com token válido', async () => {
    await teo.waitForTimeout(2000)
    const before = heard.length
    expect((await post(lia, orbit, 'end')).status).toBe(200)
    const late = { clientId: crypto.randomUUID(), text: 'depois do fim' }
    expect((await post(lia, orbit, 'messages', late)).status).toBe(404)
    expect((await post(teo, orbit, 'live')).status).toBe(404)
    await teo.waitForTimeout(3000)
    expect(client.connection.state).toBe('connected')
    expect(heard).toHaveLength(before)
  })
  client.close()
  expect(blocked).toEqual([])
})
