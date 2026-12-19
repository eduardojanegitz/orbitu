import { expect, test, type Page } from '@playwright/test'
import { FAKE_PORT, SCHEDULER_SECRET } from '../support/fake-ably'
import { expectAccessible, watchErrors } from './checks'
import { fakeSubscription, toggle } from './device'
import { button, ip, makePair } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

test('o plano lembra os dois, e quem muda pode desligar', async ({ page: teo, browser }) => {
  test.slow()
  const shot = async (name: string) => {
    if (process.env.SHOTS)
      await teo.screenshot({
        path: `${process.env.SHOTS}/${test.info().project.name}-${name}.png`,
        fullPage: true,
      })
  }
  const errors = watchErrors(teo)
  const pushes = await fakeSubscription(teo.context())
  const { guest: lia, orbit } = await makePair(teo, browser)
  const deck = await lia.request.get(`/api/orbits/${orbit}/deck`)
  const { cards } = (await deck.json()) as { cards: { id: string }[] }
  const itemId = cards[0]!.id
  const like = (who: Page) =>
    who.evaluate(
      async ([path, body]) =>
        void (await fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        })),
      [`/api/orbits/${orbit}/votes`, JSON.stringify({ itemId, value: 'LIKE' })] as const,
    )
  await teo.goto('/voce/notificacoes')
  await toggle(teo, 'Receber avisos aqui').click()
  await expect(toggle(teo, 'Receber avisos aqui')).toBeChecked()
  // Teo completa o par: o aviso de match é só de Lia.
  await like(lia)
  await like(teo)

  await teo.goto(`/orbitas/${orbit}/nossos/${itemId}`)
  await button(teo, 'Marcar quando ver').click()
  const remind = toggle(teo, 'Lembrar perto do horário')
  await expect(remind).toBeChecked()
  await expectAccessible(teo)
  await shot('lembrete')
  await teo.emulateMedia({ colorScheme: 'dark' })
  await expectAccessible(teo)
  await shot('lembrete-escuro')
  // Uma data só deste teste, para achar o pedido entre os dos outros.
  const day = new Date(
    Date.UTC(new Date().getUTCFullYear() + 1, 0, 2) + Math.random() * 300 * 864e5,
  )
  const minute = String(Math.floor(Math.random() * 60)).padStart(2, '0')
  await teo.getByLabel('Data').fill(day.toISOString().slice(0, 10))
  await teo.getByLabel('Horário', { exact: true }).fill(`15:${minute}`)
  await button(teo, 'Salvar plano').click()
  await expect(teo.getByText('Com lembrete perto do horário.')).toBeVisible()
  await shot('lembrete-marcado')

  const startsAt = Date.parse((await teo.locator('time').first().getAttribute('datetime'))!)
  type Alarm = { code: string; at: number }
  const alarms = async () =>
    ((await (await fetch(`http://localhost:${FAKE_PORT}/test/_/alarms`)).json()) as Alarm[]).filter(
      ({ at }) => at === startsAt - 60 * 60 * 1000,
    )
  await expect.poll(async () => (await alarms()).length).toBe(1)
  const ring = async (code: string) =>
    (
      await teo.request.post('/api/reminders', {
        headers: { authorization: `Bearer ${SCHEDULER_SECRET}` },
        data: { code },
      })
    ).status()
  const [first] = await alarms()
  expect(await ring(first!.code)).toBe(200)
  await expect.poll(pushes).toBe(1)
  expect(await ring(first!.code)).toBe(200)

  // Lia vê a escolha e a desliga pelo teclado, sem mudar a data.
  await lia.goto(`/orbitas/${orbit}/nossos/${itemId}`)
  await expect(lia.getByText('Com lembrete perto do horário.')).toBeVisible()
  await button(lia, 'Mudar plano').click()
  await toggle(lia, 'Lembrar perto do horário').press('Space')
  await button(lia, 'Salvar plano').click()
  await expect(button(lia, 'Mudar plano')).toBeVisible()
  await expect(lia.getByText('Com lembrete perto do horário.')).toHaveCount(0)
  await expect(lia.locator('time').first()).toBeVisible()
  expect(await pushes()).toBe(1)
  expect(errors).toEqual([])
})
