import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { announce, publishLate, publishPending } from '@/modules/orbits/events'
import { toWall } from '@/modules/planning/time'
import { getDb } from '@/platform/db'
import { backgroundDone } from '../support/background'
import { FAKE_KEY, readToken, startFakeAbly } from '../support/fake-ably'
import { makeItems } from '../support/items'
import { linked, Member, people } from '../support/member'

const db = getDb()
const PORT = 3198
const SP = 'America/Sao_Paulo'
let ably: Awaited<ReturnType<typeof startFakeAbly>>
let lia: Member, teo: Member, orbit: string

beforeAll(async () => {
  ably = await startFakeAbly(PORT)
})
beforeEach(async () => {
  vi.stubEnv('ABLY_API_KEY', FAKE_KEY)
  vi.stubEnv('ABLY_TEST_PORT', String(PORT))
  ;[lia, teo] = (await people(2)) as [Member, Member]
  orbit = await linked(lia, teo)
}, 30_000)
afterEach(() => vi.unstubAllEnvs())
afterAll(async () => {
  await ably.stop()
  await db.$disconnect()
})

const channel = () => `orbit:${orbit}`
const sent = () => ably.notices[channel()] ?? []
const pending = () => db.outboxEvent.count({ where: { orbitId: orbit, publishedAt: null } })
/** A publicação acontece depois da resposta. */
const settled = () => expect.poll(pending).toBe(0)
const post = async (who: Member, action: string, body: object = {}) => {
  const reply = await who.orbit(orbit, action, { body })
  expect(reply.status).toBe(200)
  return reply.data
}
const say = (who: Member, text = 'segredo da conversa') =>
  post(who, 'messages', { clientId: crypto.randomUUID(), text })
const vote = (who: Member, itemId: string, value: string, rest = {}) =>
  post(who, 'votes', { itemId, value, ...rest })
const plan = (itemId: string) => ({
  itemId,
  date: toWall(new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), SP).date,
  time: '20:00',
  timeZone: SP,
  revision: null,
})
/** Roda a ação e diz se ela avisou. */
async function tells(act: () => Promise<unknown>) {
  const before = sent().length
  await act()
  await settled()
  // Um aviso indevido também sairia depois da resposta.
  await backgroundDone()
  return sent().length > before
}

describe('o que gera aviso', () => {
  it('mensagem, reação, apagar, match e plano avisam; voto, favorito, leitura e desistência não', async () => {
    const [first, second] = await makeItems(2)
    const { id } = first!
    expect(await tells(() => say(teo))).toBe(true)
    const message = await db.message.findFirstOrThrow({ where: { orbitId: orbit } })
    expect(await tells(() => post(lia, 'react', { id: message.id, reaction: 'LOVE' }))).toBe(true)
    expect(await tells(() => post(teo, 'delete-message', { id: message.id }))).toBe(true)

    expect(await tells(() => vote(lia, id, 'LIKE'))).toBe(false)
    expect(await tells(() => vote(teo, second!.id, 'MAYBE'))).toBe(false)
    expect(await tells(() => vote(teo, id, 'LIKE'))).toBe(true)
    expect(await tells(() => vote(teo, id, 'LIKE'))).toBe(false)
    expect(await tells(() => post(lia, 'favorite', { itemId: id, favorite: true }))).toBe(false)
    expect(await tells(() => post(lia, 'read', { seq: 1 }))).toBe(false)
    expect(await tells(() => post(lia, 'plan', plan(id)))).toBe(true)
    // Desistir leva junto o plano, e nada disso aparece ao vivo.
    const undo = { endMatch: true, endPlan: true }
    expect(await tells(() => vote(teo, id, 'DISLIKE', undo))).toBe(false)
  })

  it('o aviso leva só um identificador, sem conteúdo, tipo de mudança nem autor', async () => {
    const [item] = await makeItems(1)
    await say(teo)
    await vote(lia, item!.id, 'LIKE')
    await vote(teo, item!.id, 'LIKE')
    await settled()
    expect(sent().length).toBeGreaterThan(0)
    const ids = (await db.outboxEvent.findMany({ where: { orbitId: orbit } })).map(({ id }) => id)
    for (const notice of sent()) {
      expect(Object.keys(notice).sort()).toEqual(['id', 'name'])
      expect(notice.name).toBe('changed')
      expect(ids).toContain(notice.id)
    }
  })
})

describe('falha na publicação', () => {
  it('a ação é salva, o aviso espera e sai com a próxima mudança, nunca com um voto', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const [item] = await makeItems(1)
    ably.failing.add(channel())
    await say(teo, 'primeira')
    await expect.poll(() => log.mock.calls.length).toBeGreaterThan(0)
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/primeira|segredo-do-ably/)
    log.mockRestore()
    expect(await pending()).toBe(1)
    ably.failing.delete(channel())

    // Se um voto secreto soltasse o aviso parado, a outra pessoa saberia que alguém votou.
    await vote(lia, item!.id, 'LIKE')
    await backgroundDone()
    expect(sent()).toHaveLength(0)
    await say(teo, 'segunda')
    await settled()
    // Um só aviso vale pelos dois.
    expect(sent()).toHaveLength(1)
  })

  it('a tarefa diária recupera o que ninguém mais tocou', async () => {
    await db.$transaction((tx) => announce(tx, orbit))
    // O banco de teste guarda avisos parados de outras órbitas: a tarefa anda de 100 em 100.
    expect((await publishLate()).sent).toBeGreaterThanOrEqual(1)
    for (let round = 0; round < 50 && (await pending()); round++) await publishLate()
    expect(await pending()).toBe(0)
    expect(sent()).toHaveLength(1)
    await publishPending(orbit)
    expect(sent()).toHaveLength(1)
  })

  it('sem chave, nada é publicado e o app continua funcionando', async () => {
    vi.stubEnv('ABLY_API_KEY', '')
    await say(teo)
    await publishPending(orbit)
    expect(await pending()).toBe(1)
    expect((await lia.orbit(orbit, 'live')).data).toEqual({ code: 'LIVE_OFF' })
  })
})

describe('encerramento', () => {
  it('nenhum aviso sai depois do fim, nem o que estava parado, e o token não renova', async () => {
    await db.$transaction((tx) => announce(tx, orbit))
    await post(lia, 'end')
    await publishPending(orbit)
    await publishLate()
    expect(sent()).toHaveLength(0)
    for (const who of [lia, teo]) expect((await who.orbit(orbit, 'live')).status).toBe(404)
  })
})

describe('token', () => {
  it('só ouve o canal desta órbita, por até 1 hora, com um código que não diz quem é a pessoa', async () => {
    const { token, channel: name } = (await post(lia, 'live')) as Record<string, string>
    expect(name).toBe(channel())
    const { capability, claims } = readToken(token!)
    expect(capability).toEqual({ [channel()]: ['message-subscribe'] })
    expect(Object.keys(claims).sort()).toEqual([
      'exp',
      'iat',
      'x-ably-capability',
      'x-ably-clientId',
    ])
    // O mesmo a cada renovação, para não contar como outra pessoa.
    const codeOf = async (who: Member) =>
      readToken((await post(who, 'live')).token as string).claims['x-ably-clientId']
    expect(await codeOf(lia)).toBe(claims['x-ably-clientId'])
    expect(await codeOf(teo)).not.toBe(claims['x-ably-clientId'])
    expect(claims['x-ably-clientId']).not.toContain(lia.id)
    expect(Number(claims.exp) - Number(claims.iat)).toBe(3600)
    expect(() => readToken(token!, Date.now() + 3_601_000)).toThrow('vencido')
    expect(token).not.toContain(FAKE_KEY.split(':')[1])
  })

  it('quem é de fora recebe 404, e pedidos demais são recusados', async () => {
    const eva = await Member.create()
    expect((await eva.orbit(orbit, 'live')).status).toBe(404)
    const codes = await Promise.all(Array.from({ length: 31 }, () => teo.orbit(orbit, 'live')))
    expect(codes.filter(({ status }) => status === 429)).toHaveLength(1)
  })
})
