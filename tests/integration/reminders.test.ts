import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as preferences } from '@/app/api/account/preferences/route'
import { POST as enable } from '@/app/api/account/push/route'
import { POST as alarmRoute } from '@/app/api/reminders/route'
import { fireReminder, reminderTime, scheduleLate } from '@/modules/planning/reminders'
import { toWall } from '@/modules/planning/time'
import { getDb } from '@/platform/db'
import { backgroundDone } from '../support/background'
import { SCHEDULER_SECRET, startFakeAbly } from '../support/fake-ably'
import { makeItems } from '../support/items'
import { linked, Member, people } from '../support/member'
import { makeDevice, TEST_VAPID_KEY } from '../support/push-device'

const db = getDb()
const PORT = 3196
const SP = 'America/Sao_Paulo'
const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
type Device = ReturnType<typeof makeDevice>

let service: Awaited<ReturnType<typeof startFakeAbly>>
let lia: Member, teo: Member, orbit: string, item: string, liaPhone: Device, teoPhone: Device

const post = async (who: Member, action: string, body: object = {}) => {
  const reply = await who.orbit(orbit, action, { body })
  expect(reply.status).toBe(200)
  return reply.data
}
const vote = (who: Member, value: string, rest = {}) =>
  post(who, 'votes', { itemId: item, value, ...rest })
const current = () => db.plan.findFirst({ where: { match: { orbitId: orbit, itemId: item } } })
const save = async (who: Member, inMs: number, remind = true) =>
  post(who, 'plan', {
    itemId: item,
    ...toWall(new Date(Date.now() + inMs), SP),
    timeZone: SP,
    revision: (await current())?.revision ?? null,
    remind,
  })
const alarmsOf = (code: string) => service.alarms.filter((alarm) => alarm.code === code)
/** O plano salvo, depois que o agendador recebeu o pedido, que sai depois da resposta. */
async function scheduled() {
  await expect.poll(async () => (await current())?.scheduledAt ?? null).not.toBeNull()
  return (await current())!
}
const ring = (code: unknown, secret = SCHEDULER_SECRET) =>
  alarmRoute(
    new Request('http://localhost:3000/api/reminders', {
      method: 'POST',
      headers: { authorization: `Bearer ${secret}` },
      body: JSON.stringify({ code }),
    }),
  ).then(({ status }) => status)
async function buzzes(act: () => Promise<unknown>) {
  const count = () => [liaPhone, teoPhone].map(({ name }) => service.pushes[name]?.length ?? 0)
  // O que veio antes pode ainda estar saindo, e não é desta ação.
  await backgroundDone()
  const before = count()
  await act()
  await backgroundDone()
  return count().map((now, i) => now - before[i]!)
}

beforeAll(async () => {
  service = await startFakeAbly(PORT)
})
beforeEach(async () => {
  vi.stubEnv('SCHEDULER_URL', `http://localhost:${PORT}`)
  vi.stubEnv('SCHEDULER_SECRET', SCHEDULER_SECRET)
  vi.stubEnv('VAPID_PRIVATE_KEY', TEST_VAPID_KEY)
  vi.stubEnv('PUSH_TEST_PORT', String(PORT))
  service.scheduler.failures = 0
  ;[lia, teo] = (await people(2)) as [Member, Member]
  orbit = await linked(lia, teo)
  item = (await makeItems(1))[0]!.id
  await vote(lia, 'LIKE')
  await vote(teo, 'LIKE')
  liaPhone = makeDevice(PORT)
  teoPhone = makeDevice(PORT)
  for (const [who, device] of [
    [lia, liaPhone],
    [teo, teoPhone],
  ] as const)
    await who.send(enable, '/api/account/push', { body: device.body })
  await backgroundDone()
}, 30_000)
afterEach(() => vi.unstubAllEnvs())
afterAll(async () => {
  await service.stop()
  await db.$disconnect()
})

describe('agendar', () => {
  it('uma hora antes; em cima da hora, no próprio horário', () => {
    const now = Date.UTC(2027, 0, 1, 12)
    const at = (ms: number) => reminderTime(new Date(now + ms), now).getTime() - now
    expect([at(DAY), at(HOUR + 1), at(HOUR), at(MINUTE)]).toEqual([DAY - HOUR, 1, HOUR, MINUTE])
  })

  it('o agendador recebe só um código e a hora', async () => {
    await save(lia, 2 * DAY)
    const plan = await scheduled()
    expect(alarmsOf(plan.revision)).toEqual([
      { code: plan.revision, at: plan.startsAt.getTime() - HOUR },
    ])
    const known = [lia.id, teo.id, orbit, item, plan.matchId]
    for (const id of known) expect(JSON.stringify(service.alarms)).not.toContain(id)
  })

  it('sem pedir lembrete, nada sai; mudar só o lembrete não repete a data na conversa', async () => {
    await save(lia, 2 * DAY, false)
    const before = service.alarms.length
    const cards = () => db.message.count({ where: { orbitId: orbit } })
    const told = await cards()
    const events = await db.outboxEvent.count({ where: { orbitId: orbit } })
    const old = (await current())!
    expect(old.scheduledAt).toBeNull()
    expect(await buzzes(() => save(teo, 2 * DAY, true))).toEqual([0, 0])
    const plan = await scheduled()
    expect(plan.revision).not.toBe(old.revision)
    expect(service.alarms.length).toBe(before + 1)
    expect(await cards()).toBe(told)
    // A tela da outra pessoa se atualiza.
    expect(await db.outboxEvent.count({ where: { orbitId: orbit } })).toBe(events + 1)
  })

  it('agendador fora do ar: o plano vale, e a tarefa diária agenda depois', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    service.scheduler.failures = 1
    await save(lia, 2 * DAY)
    expect(alarmsOf((await scheduled()).revision), 'tenta duas vezes').toHaveLength(1)
    service.scheduler.failures = 2
    await save(lia, 3 * DAY)
    await expect.poll(() => log.mock.calls.length).toBeGreaterThan(0)
    log.mockRestore()
    const plan = (await current())!
    expect([plan.scheduledAt, alarmsOf(plan.revision).length]).toEqual([null, 0])
    expect((await scheduleLate()).scheduled).toBeGreaterThan(0)
    expect(alarmsOf(plan.revision)).toHaveLength(1)
    await scheduleLate()
    expect(alarmsOf(plan.revision), 'não repete').toHaveLength(1)
  })

  it('sem agendador ou sem avisos no servidor, o pedido é ignorado', async () => {
    vi.stubEnv('VAPID_PRIVATE_KEY', '')
    await save(lia, 2 * DAY)
    expect((await current())!.remind).toBe(false)
    vi.stubEnv('VAPID_PRIVATE_KEY', TEST_VAPID_KEY)
    vi.stubEnv('SCHEDULER_URL', '')
    vi.stubEnv('SCHEDULER_SECRET', '')
    await save(lia, 3 * DAY)
    expect((await current())!.remind).toBe(false)
    expect(await ring((await current())!.revision)).toBe(404)
  })
})

describe('lembrar', () => {
  it('avisa os dois uma vez, mesmo com alarmes repetidos e simultâneos', async () => {
    await save(lia, 2 * DAY)
    const { revision } = await scheduled()
    const codes = await buzzes(() => Promise.all(Array.from({ length: 6 }, () => ring(revision))))
    expect(codes).toEqual([1, 1])
    expect(await buzzes(async () => expect(await ring(revision)).toBe(200))).toEqual([0, 0])
    const { data, headers } = service.pushes[liaPhone.name]!.at(-1)!
    expect(liaPhone.open(data)).toEqual({
      title: 'Orbitu',
      body: 'Um plano de vocês está chegando.',
      url: `/orbitas/${orbit}/nossos/${item}`,
    })
    // O serviço de push não distingue um lembrete de uma mensagem.
    await post(teo, 'messages', { clientId: crypto.randomUUID(), text: 'oi' })
    await expect.poll(() => service.pushes[liaPhone.name]!.at(-1)!.data.equals(data)).toBe(false)
    const message = service.pushes[liaPhone.name]!.at(-1)!
    expect(message.data.length).toBe(data.length)
    expect(Object.keys(message.headers).sort()).toEqual(Object.keys(headers).sort())
  })

  it('quem desligou a categoria não recebe, e a outra pessoa recebe', async () => {
    await save(lia, 2 * DAY)
    const { revision } = await scheduled()
    await lia.send(preferences, '/api/account/preferences', { body: { notifyReminders: false } })
    expect(await buzzes(() => ring(revision))).toEqual([0, 1])
  })

  const changes: [string, () => Promise<unknown>][] = [
    ['mudar a hora', () => save(teo, 3 * DAY)],
    ['desligar o lembrete', () => save(teo, 2 * DAY, false)],
    [
      'desmarcar',
      async () => post(teo, 'cancel-plan', { itemId: item, revision: (await current())!.revision }),
    ],
    ['marcar como realizado', () => post(teo, 'experience', { itemId: item, completed: true })],
    ['desfazer o match', () => vote(teo, 'MAYBE', { endMatch: true, endPlan: true })],
    ['encerrar a órbita', () => post(teo, 'end')],
  ]
  it.each(changes)('%s cancela o lembrete antigo', async (_, act) => {
    await save(lia, 2 * DAY)
    const { revision } = await scheduled()
    await act()
    expect(await buzzes(async () => expect(await ring(revision)).toBe(200))).toEqual([0, 0])
  })

  it('depois de mudar, só o horário novo avisa', async () => {
    await save(lia, 2 * DAY)
    const first = await scheduled()
    await save(teo, 3 * DAY)
    const second = await scheduled()
    expect(alarmsOf(second.revision)[0]!.at).toBeGreaterThan(alarmsOf(first.revision)[0]!.at)
    expect(await buzzes(() => ring(first.revision))).toEqual([0, 0])
    expect(await buzzes(() => ring(second.revision))).toEqual([1, 1])
  })

  it('alarme muito atrasado não lembra de um plano que já começou', async () => {
    await save(lia, 2 * DAY)
    const { revision, startsAt } = await scheduled()
    expect(await buzzes(() => fireReminder(revision, startsAt.getTime() + 16 * MINUTE))).toEqual([
      0, 0,
    ])
    expect(await buzzes(() => fireReminder(revision, startsAt.getTime() + 14 * MINUTE))).toEqual([
      1, 1,
    ])
  })

  it('a rota exige o segredo, recusa código malformado e não diz se o código existe', async () => {
    await save(lia, 2 * DAY)
    const { revision } = await scheduled()
    expect(await buzzes(async () => expect(await ring(revision, 'errado')).toBe(401))).toEqual([
      0, 0,
    ])
    expect(await ring('x')).toBe(400)
    expect(await ring(crypto.randomUUID())).toBe(200)
  })
})
