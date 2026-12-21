import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET as exportRoute } from '@/app/api/account/export/route'
import { POST as preferences } from '@/app/api/account/preferences/route'
import { DELETE as disable, POST as enable } from '@/app/api/account/push/route'
import { DELETE as endSessionRoute } from '@/app/api/account/sessions/[id]/route'
import { toWall } from '@/modules/planning/time'
import { getDb } from '@/platform/db'
import { backgroundDone } from '../support/background'
import { startFakeAbly } from '../support/fake-ably'
import { makeItems } from '../support/items'
import { linked, Member, people } from '../support/member'
import { makeDevice, TEST_VAPID_KEY } from '../support/push-device'
import { usageToday } from '../support/usage'

const db = getDb()
const PORT = 3197
const SP = 'America/Sao_Paulo'
const GENERIC = { title: 'Orbitu', body: 'Tem novidade em uma das suas órbitas.' }
type Device = ReturnType<typeof makeDevice>

let service: Awaited<ReturnType<typeof startFakeAbly>>
let lia: Member, teo: Member, orbit: string, liaPhone: Device, teoPhone: Device

const activate = (who: Member, device: Device) =>
  who.send(enable, '/api/account/push', { body: device.body })
const received = (device: Device) => service.pushes[device.name] ?? []
const post = async (who: Member, action: string, body: object = {}) => {
  const reply = await who.orbit(orbit, action, { body })
  expect(reply.status).toBe(200)
  return reply.data
}
const say = (who: Member, text = 'segredo da conversa', clientId = crypto.randomUUID()) =>
  post(who, 'messages', { clientId, text })
const vote = (who: Member, itemId: string, value: string, rest = {}) =>
  post(who, 'votes', { itemId, value, ...rest })
const prefer = (who: Member, body: object) =>
  who.send(preferences, '/api/account/preferences', { body })
/** O envio acontece depois da resposta: espera tudo terminar, inclusive um aviso indevido. */
async function buzzes(act: () => Promise<unknown>) {
  await backgroundDone()
  const before = [liaPhone, teoPhone].map((device) => received(device).length)
  await act()
  await backgroundDone()
  const [l, t] = [liaPhone, teoPhone].map((device, i) => received(device).length - before[i]!)
  return { lia: l, teo: t }
}
const NOBODY = { lia: 0, teo: 0 }

beforeAll(async () => {
  service = await startFakeAbly(PORT)
})
beforeEach(async () => {
  vi.stubEnv('VAPID_PRIVATE_KEY', TEST_VAPID_KEY)
  vi.stubEnv('PUSH_TEST_PORT', String(PORT))
  ;[lia, teo] = (await people(2)) as [Member, Member]
  orbit = await linked(lia, teo)
  liaPhone = makeDevice(PORT)
  teoPhone = makeDevice(PORT)
  expect((await activate(lia, liaPhone)).status).toBe(200)
  expect((await activate(teo, teoPhone)).status).toBe(200)
}, 30_000)
afterEach(() => vi.unstubAllEnvs())
afterAll(async () => {
  await service.stop()
  await db.$disconnect()
})

describe('o que avisa, e quem', () => {
  it('só a outra pessoa, uma vez, e nunca por voto, favorito, leitura, reação ou desistência', async () => {
    const [first, second] = await makeItems(2)
    const { id } = first!
    const clientId = crypto.randomUUID()
    expect(await buzzes(() => say(teo, 'oi', clientId))).toEqual({ lia: 1, teo: 0 })
    expect(await buzzes(() => say(teo, 'oi', clientId)), 'reenvio').toEqual(NOBODY)
    const message = await db.message.findFirstOrThrow({ where: { orbitId: orbit } })
    expect(await buzzes(() => post(lia, 'react', { id: message.id, reaction: 'LOVE' }))).toEqual(
      NOBODY,
    )
    expect(await buzzes(() => post(teo, 'delete-message', { id: message.id }))).toEqual(NOBODY)
    expect(await buzzes(() => post(lia, 'read', { seq: 1 }))).toEqual(NOBODY)

    expect(await buzzes(() => vote(lia, id, 'LIKE'))).toEqual(NOBODY)
    expect(await buzzes(() => vote(teo, second!.id, 'MAYBE'))).toEqual(NOBODY)
    expect(await buzzes(() => vote(teo, id, 'LIKE')), 'match').toEqual({ lia: 1, teo: 0 })
    expect(await buzzes(() => post(lia, 'favorite', { itemId: id, favorite: true }))).toEqual(
      NOBODY,
    )
    const date = toWall(new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), SP).date
    const plan = { itemId: id, date, time: '20:00', timeZone: SP, revision: null }
    expect(await buzzes(() => post(lia, 'plan', plan))).toEqual({ lia: 0, teo: 1 })
    const undo = { endMatch: true, endPlan: true }
    expect(await buzzes(() => vote(teo, id, 'DISLIKE', undo)), 'desfeito').toEqual(NOBODY)
    expect(await buzzes(() => vote(teo, id, 'LIKE')), 'refeito').toEqual(NOBODY)
  }, 30_000)

  it('quem convidou é avisado do aceite', async () => {
    const eva = await Member.create()
    const id = await lia.createOrbit()
    const { token } = await lia.inviteOf(id)
    expect(await buzzes(() => eva.join(token))).toEqual({ lia: 1, teo: 0 })
  })
})

describe('o que o aviso mostra', () => {
  it('texto igual para tudo, cifrado, sem nome, título, mensagem nem tipo', async () => {
    const [item] = await makeItems(1)
    await vote(lia, item!.id, 'LIKE')
    await buzzes(() => say(teo))
    await buzzes(() => vote(teo, item!.id, 'LIKE'))
    const [message, match] = received(liaPhone)
    const expected = { ...GENERIC, url: `/orbitas/${orbit}/chat` }
    for (const { data, headers } of [message!, match!]) {
      expect(liaPhone.open(data)).toEqual(expected)
      for (const secret of ['Orbitu', orbit, 'segredo']) expect(data.includes(secret)).toBe(false)
      expect(JSON.stringify(headers)).not.toContain(orbit)
      expect(headers.authorization).toMatch(/^vapid t=/)
    }
    // Nem o tamanho diz ao serviço de push se foi match ou mensagem.
    expect(message!.data.length).toBe(match!.data.length)
    expect(message!.headers.topic).toBe(match!.headers.topic)
    // Duas pessoas da mesma órbita não podem ser ligadas uma à outra por ali.
    await buzzes(() => say(lia))
    expect(received(teoPhone).at(-1)!.headers.topic).not.toBe(message!.headers.topic)
  })
})

describe('categorias', () => {
  it('desligar vale na hora, e uma não mexe na outra', async () => {
    const [item] = await makeItems(1)
    await vote(lia, item!.id, 'LIKE')
    expect((await prefer(lia, { notifyMessages: false })).status).toBe(200)
    expect(await buzzes(() => say(teo))).toEqual(NOBODY)
    expect(await buzzes(() => vote(teo, item!.id, 'LIKE'))).toEqual({ lia: 1, teo: 0 })
    await prefer(lia, { notifyMessages: true, notifyMatches: false })
    expect(await buzzes(() => say(teo))).toEqual({ lia: 1, teo: 0 })
  })
})

describe('fim', () => {
  const devices = () => db.pushSubscription.count({ where: { endpoint: liaPhone.body.endpoint } })

  it('sair da conta remove a inscrição', async () => {
    expect((await lia.auth('/sign-out')).status).toBe(200)
    expect(await devices()).toBe(0)
    expect(await buzzes(() => say(teo))).toEqual(NOBODY)
  })

  // Separados: a limpeza diária, testada em outro arquivo ao mesmo tempo, apaga sessão vencida.
  it('sessão vencida não recebe', async () => {
    const { id } = await db.session.findFirstOrThrow({ where: { userId: lia.id } })
    await db.session.update({ where: { id }, data: { expiresAt: new Date(Date.now() - 1000) } })
    expect(await buzzes(() => say(teo))).toEqual(NOBODY)
  })

  it('encerrar a sessão por outro aparelho também remove', async () => {
    const { id } = await db.session.findFirstOrThrow({ where: { userId: lia.id } })
    const path = `/api/account/sessions/${id}`
    const reply = await lia.send(
      (request) => endSessionRoute(request, { params: Promise.resolve({ id }) }),
      path,
      { method: 'DELETE' },
    )
    expect(reply.status).toBe(200)
    expect(await devices()).toBe(0)
  })

  it('órbita encerrada não avisa, nem do encerramento', async () => {
    expect(await buzzes(() => post(teo, 'end'))).toEqual(NOBODY)
  })

  it('inscrição que o navegador descartou é apagada; falha passageira não', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    service.pushStatus[liaPhone.name] = 503
    const failed = await usageToday('PUSH_FAILED')
    await buzzes(() => say(teo))
    expect(await devices()).toBe(1)
    // O painel conta a falha, sem saber de quem era (ADR 0040).
    expect(await usageToday('PUSH_FAILED')).toBeGreaterThanOrEqual(failed + 1)
    expect(log).toHaveBeenCalled()
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/localhost|segredo/)
    log.mockRestore()
    service.pushStatus[liaPhone.name] = 410
    await buzzes(() => say(teo))
    expect(await devices()).toBe(0)
  })
})

describe('inscrição', () => {
  it('é uma por sessão; o aparelho passa a ser só de quem o ativou por último', async () => {
    await activate(teo, liaPhone)
    const rows = await db.pushSubscription.findMany({
      where: { session: { userId: { in: [lia.id, teo.id] } } },
      select: { endpoint: true, session: { select: { userId: true } } },
    })
    expect(rows).toEqual([{ endpoint: liaPhone.body.endpoint, session: { userId: teo.id } }])
  })

  it('recusa destino estranho, chave malformada, outra origem e quem não entrou', async () => {
    const bad = (body: object, headers = {}) =>
      lia.send(enable, '/api/account/push', { body: { ...liaPhone.body, ...body }, headers })
    const inside = await bad({ endpoint: 'https://169.254.169.254/latest' })
    expect([inside.status, inside.data.code]).toEqual([400, 'PUSH_UNSUPPORTED'])
    expect((await bad({ auth: 'curta' })).status).toBe(400)
    expect((await bad({ userId: teo.id })).status).toBe(400)
    expect((await bad({}, { origin: 'https://outro.example' })).status).toBe(403)
    const visitor = new Member()
    expect((await activate(visitor, makeDevice(PORT))).status).toBe(401)
  })

  it('desligar o aparelho apaga, e o arquivo exportado não traz o endereço', async () => {
    const { text } = await lia.send(exportRoute, '/api/account/export', { method: 'GET' })
    expect(JSON.parse(text).notificationDevices).toHaveLength(1)
    for (const secret of Object.values(liaPhone.body)) expect(text).not.toContain(secret)
    await lia.send(disable, '/api/account/push', { method: 'DELETE' })
    expect(await buzzes(() => say(teo))).toEqual(NOBODY)
  })

  it('sem chave no servidor, o app funciona e recusa a ativação', async () => {
    vi.stubEnv('VAPID_PRIVATE_KEY', '')
    expect((await activate(lia, liaPhone)).data.code).toBe('PUSH_OFF')
    expect(await buzzes(() => say(teo))).toEqual(NOBODY)
  })
})

describe('contador de matches novos', () => {
  const fresh = async (who: Member) => {
    const { data } = await who.orbit(orbit, 'unread', { method: 'GET' })
    return (data as { matches: number }).matches
  }

  it('nasce igual para os dois, some para quem abre a lista e ignora o match desfeito', async () => {
    const [a, b] = await makeItems(2)
    for (const { id } of [a!, b!]) {
      await vote(lia, id, 'LIKE')
      expect(await fresh(lia)).toBe(id === a!.id ? 0 : 1)
      await vote(teo, id, 'LIKE')
    }
    expect([await fresh(lia), await fresh(teo)]).toEqual([2, 2])
    await post(lia, 'seen', { itemId: a!.id })
    expect([await fresh(lia), await fresh(teo)]).toEqual([1, 2])
    await post(lia, 'seen')
    expect([await fresh(lia), await fresh(teo)]).toEqual([0, 2])
    await vote(lia, a!.id, 'MAYBE', { endMatch: true })
    expect(await fresh(teo)).toBe(1)
    // Refeito, não volta a ser novidade para quem já o viu.
    await vote(lia, a!.id, 'LIKE')
    expect([await fresh(lia), await fresh(teo)]).toEqual([0, 2])
  })
})
