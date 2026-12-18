import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { POST as deleteRoute } from '@/app/api/account/delete/route'
import { GET as exportRoute } from '@/app/api/account/export/route'
import { VOTE_VALUES, type VoteInput } from '@/modules/discovery/rules'
import { castVote, purgeOldEvents } from '@/modules/discovery/votes'
import { requireOrbitAccess, type OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'
import { makeItems } from '../support/items'
import { linked, Member, people } from '../support/member'
import { PASSWORD } from '../support/person'

const db = getDb()
type Value = VoteInput['value']

const vote = (who: Member, orbit: string, itemId: string, value: Value, endMatch = false) =>
  who.orbit(orbit, 'votes', { body: { itemId, value, endMatch } })
const cast = (access: OrbitAccess, itemId: string, value: Value) =>
  castVote(access, { itemId, value, endMatch: true })
const matchOf = (orbitId: string, itemId: string) =>
  db.match.findUnique({ where: { orbitId_itemId: { orbitId, itemId } }, include: { events: true } })

/** Verdade esperada: match ativo se, e só se, os dois curtiram; cada mudança gerou um aviso. */
async function expectConsistent(orbitId: string) {
  const wrong = await db.$queryRaw`
    SELECT item_id FROM (SELECT item_id FROM vote WHERE orbit_id = ${orbitId}::uuid AND value = 'LIKE'
      GROUP BY 1 HAVING count(*) = 2) l
    FULL JOIN (SELECT item_id FROM match WHERE orbit_id = ${orbitId}::uuid AND status = 'ACTIVE') m
    USING (item_id) WHERE l IS NULL OR m IS NULL`
  expect(wrong).toEqual([])
  const matches = await db.match.findMany({ where: { orbitId }, include: { events: true } })
  for (const { status, events } of matches)
    expect(events.length % 2).toBe(status === 'ACTIVE' ? 1 : 0)
}

async function inParallel<T>(list: T[], width: number, run: (item: T) => Promise<unknown>) {
  const queue = [...list]
  const worker = async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) await run(next)
  }
  await Promise.all(Array.from({ length: width }, worker))
}

let lia: Member, teo: Member, orbit: string, asLia: OrbitAccess, asTeo: OrbitAccess
beforeAll(async () => {
  ;[lia, teo] = (await people(2)) as [Member, Member]
  orbit = await linked(lia, teo)
  asLia = await requireOrbitAccess(lia.id, orbit)
  asTeo = await requireOrbitAccess(teo.id, orbit)
}, 30_000)
afterAll(() => db.$disconnect())

describe('match', () => {
  it('só nasce de LIKE com LIKE, em qualquer ordem', async () => {
    const items = await makeItems(18)
    let i = 0
    for (const [first, second] of [
      [lia, teo],
      [teo, lia],
    ] as const)
      for (const a of VOTE_VALUES)
        for (const b of VOTE_VALUES) {
          const { id } = items[i++]!
          expect((await vote(first, orbit, id, a)).text).toBe('{"match":null}')
          const { data } = await vote(second, orbit, id, b)
          const mutual = a === 'LIKE' && b === 'LIKE'
          expect(data.match, `${a} e ${b}`).toEqual(
            mutual ? { id: expect.any(String), isNew: true } : null,
          )
          expect((await matchOf(orbit, id))?.status).toBe(mutual ? 'ACTIVE' : undefined)
        }
  }, 30_000)

  it('500 pares de likes simultâneos: nenhum match perdido nem duplicado', async () => {
    const items = await makeItems(500)
    const news: string[] = []
    await inParallel(items, 8, async ({ id }) => {
      const results = await Promise.all([cast(asLia, id, 'LIKE'), cast(asTeo, id, 'LIKE')])
      news.push(...results.flatMap(({ match }) => (match?.isNew ? [match.id] : [])))
    })
    const where = { orbitId: orbit, itemId: { in: items.map(({ id }) => id) } }
    expect(await db.match.count({ where: { ...where, status: 'ACTIVE' } })).toBe(500)
    // Cada match foi anunciado a exatamente uma pessoa: a que completou o par.
    expect(new Set(news).size).toBe(500)
    expect(news.length).toBe(500)
    expect(await db.outboxEvent.count({ where: { match: where } })).toBe(500)
    await expectConsistent(orbit)
  }, 60_000)

  it('1.500 mudanças aleatórias simultâneas terminam coerentes', async () => {
    const items = await makeItems(12)
    const any = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!
    const moves = Array.from({ length: 1500 }, () => [
      any([asLia, asTeo]),
      any(items).id,
      any(['LIKE', 'LIKE', ...VOTE_VALUES] as const),
    ]) as [OrbitAccess, string, Value][]
    await inParallel(moves, 16, ([who, id, value]) => cast(who, id, value))
    await expectConsistent(orbit)
  }, 60_000)

  it('a mesma requisição repetida gera um match e um aviso, e devolve o match', async () => {
    const [item] = await makeItems(1)
    await vote(lia, orbit, item!.id, 'LIKE')
    const replies = await Promise.all(
      Array.from({ length: 8 }, () => vote(teo, orbit, item!.id, 'LIKE')),
    )
    expect(new Set(replies.map(({ data }) => data.match.id)).size).toBe(1)
    expect(replies.filter(({ data }) => data.match.isNew)).toHaveLength(1)
    expect((await matchOf(orbit, item!.id))!.events).toHaveLength(1)
  })

  it('desfazer pede confirmação, preserva o histórico, e curtir de novo reativa o mesmo', async () => {
    const [item] = await makeItems(1)
    const { id } = item!
    await vote(lia, orbit, id, 'LIKE')
    const matchId = (await vote(teo, orbit, id, 'LIKE')).data.match.id
    await db.match.update({ where: { id: matchId }, data: { experience: 'COMPLETED' } })

    expect(await vote(lia, orbit, id, 'MAYBE')).toMatchObject({
      status: 409,
      data: { code: 'MATCH_WOULD_END' },
    })
    expect((await matchOf(orbit, id))!.status).toBe('ACTIVE')
    expect((await vote(lia, orbit, id, 'MAYBE', true)).text).toBe('{"match":null}')
    expect(await matchOf(orbit, id)).toMatchObject({ status: 'INACTIVE', experience: 'COMPLETED' })
    // Trocar entre Talvez e Não curtir depois disso não gera sinal nenhum.
    await vote(lia, orbit, id, 'DISLIKE')
    expect((await matchOf(orbit, id))!.events).toHaveLength(2)

    expect((await vote(lia, orbit, id, 'LIKE')).data.match).toEqual({ id: matchId, isNew: true })
    const back = (await matchOf(orbit, id))!
    expect(back).toMatchObject({ status: 'ACTIVE', experience: 'COMPLETED' })
    expect(back.events).toHaveLength(3)
  })

  it('votos de uma órbita não contam em outra', async () => {
    const eva = await Member.create()
    const other = await linked(lia, eva)
    const [item] = await makeItems(1)
    await vote(lia, orbit, item!.id, 'LIKE')
    expect((await vote(eva, other, item!.id, 'LIKE')).data.match).toBeNull()
    expect(await matchOf(other, item!.id)).toBeNull()
  })

  it('voto e encerramento simultâneos: nada é gravado depois do fim', async () => {
    const [a, b] = (await people(2)) as [Member, Member]
    const id = await linked(a, b)
    const items = await makeItems(20)
    const [, ...votes] = await Promise.all([
      a.orbit(id, 'end'),
      ...items.map((item) => vote(b, id, item.id, 'LIKE')),
    ])
    const saved = votes.filter(({ status }) => status === 200).length
    expect(votes.every(({ status }) => status === 200 || status === 404)).toBe(true)
    expect(await db.vote.count({ where: { orbitId: id } })).toBe(saved)
    expect((await vote(b, id, items[0]!.id, 'DISLIKE')).status).toBe(404)
  }, 30_000)

  it('recusa valor e conteúdo inválidos', async () => {
    const [item] = await makeItems(1)
    expect((await vote(lia, orbit, item!.id, 'SUPERLIKE' as Value)).status).toBe(400)
    expect(await vote(lia, orbit, crypto.randomUUID(), 'LIKE')).toMatchObject({
      status: 404,
      data: { code: 'ITEM_NOT_FOUND' },
    })
  })
})

describe('privacidade dos votos', () => {
  it('a resposta sem match é idêntica, qualquer que seja o voto da outra pessoa', async () => {
    const items = await makeItems(4)
    const pending = await lia.createOrbit()
    await vote(teo, orbit, items[1]!.id, 'DISLIKE')
    await vote(teo, orbit, items[2]!.id, 'MAYBE')
    const log = vi.spyOn(console, 'error')
    const before = await db.outboxEvent.count({ where: { orbitId: orbit } })
    const replies = [
      await vote(lia, orbit, items[0]!.id, 'LIKE'),
      await vote(lia, orbit, items[1]!.id, 'LIKE'),
      await vote(lia, orbit, items[2]!.id, 'LIKE'),
      await vote(lia, pending, items[3]!.id, 'LIKE'),
    ].map(({ status, text, headers }) => JSON.stringify([status, text, [...headers]]))
    expect(new Set(replies).size).toBe(1)
    expect(await db.outboxEvent.count({ where: { orbitId: orbit } })).toBe(before)
    expect(log).not.toHaveBeenCalled()
    log.mockRestore()
  })

  it('o banco não guarda data de voto nem autor de mudança no match', async () => {
    const columns = await db.$queryRaw<{ table_name: string; column_name: string }[]>`
      SELECT table_name::text, column_name::text FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name IN ('vote', 'match', 'outbox_event')`
    const of = (table: string) =>
      columns.filter((c) => c.table_name === table).map((c) => c.column_name)
    expect(of('vote').sort()).toEqual(['item_id', 'orbit_id', 'slot', 'value'])
    for (const name of [...of('match'), ...of('outbox_event')])
      expect(name).not.toMatch(/user|slot/)
  })

  it('a exportação traz os próprios votos e os matches, nunca os da outra pessoa', async () => {
    const [a, b] = (await people(2)) as [Member, Member]
    const id = await linked(a, b)
    const [both, mine, secret] = await makeItems(3)
    await vote(a, id, both!.id, 'LIKE')
    await vote(b, id, both!.id, 'LIKE')
    await vote(a, id, mine!.id, 'MAYBE')
    await vote(b, id, secret!.id, 'DISLIKE')
    const exported = () => a.send(exportRoute, '/api/account/export', { method: 'GET' })
    const { data, text } = await exported()
    expect(data.votes).toHaveLength(2)
    expect(data.votes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          value: 'LIKE',
          item: expect.objectContaining({ title: both!.title }),
        }),
        expect.objectContaining({
          value: 'MAYBE',
          item: expect.objectContaining({ title: mine!.title }),
        }),
      ]),
    )
    expect(data.matches).toMatchObject([{ status: 'ACTIVE', item: { title: both!.title } }])
    expect(text).not.toContain(secret!.title)
    expect(text).not.toContain('DISLIKE')

    // Órbita encerrada: 30 dias para exportar, depois nada.
    await a.orbit(id, 'end')
    expect((await exported()).data.votes).toHaveLength(2)
    const old = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000)
    await db.orbit.update({ where: { id }, data: { endedAt: old } })
    expect((await exported()).data).toMatchObject({ votes: [], matches: [] })
  })

  it('excluir a conta apaga os votos da pessoa e mantém os da outra', async () => {
    const [a, b] = (await people(2)) as [Member, Member]
    const id = await linked(a, b)
    const [item] = await makeItems(1)
    await vote(a, id, item!.id, 'LIKE')
    await vote(b, id, item!.id, 'LIKE')
    const { status } = await a.send(deleteRoute, '/api/account/delete', {
      body: { password: PASSWORD },
    })
    expect(status).toBe(200)
    expect(await db.vote.findMany({ where: { orbitId: id } })).toMatchObject([{ slot: 'B' }])
  })
})

describe('votar antes do aceite', () => {
  it('os votos valem no aceite, e o convite não fala deles', async () => {
    const [a, b] = (await people(2)) as [Member, Member]
    const id = await a.createOrbit()
    const [item] = await makeItems(1)
    const { token } = await a.inviteOf(id)
    await b.open({ token })
    const before = await b.preview()
    await vote(a, id, item!.id, 'LIKE')
    expect(await b.preview()).toEqual(before)
    const accepted = await b.accept(before!.id)
    expect(accepted.status).toBe(200)
    expect(accepted.text).not.toMatch(/vot|LIKE/i)
    expect((await vote(b, id, item!.id, 'LIKE')).data.match).toMatchObject({ isNew: true })
  })

  it('convidar de novo com votos pede uma escolha, e o convite atual continua até ela', async () => {
    const a = await Member.create()
    const id = await a.createOrbit()
    const renew = (body: object = {}) => a.orbit(id, 'invite', { body })
    expect((await renew()).status).toBe(200)

    const [item] = await makeItems(1)
    await vote(a, id, item!.id, 'LIKE')
    const { token } = await a.inviteOf(id)
    expect(await renew()).toMatchObject({ status: 409, data: { code: 'VOTES_CHOICE_NEEDED' } })
    expect((await a.inviteOf(id)).token).toBe(token)

    expect((await renew({ votes: 'keep' })).status).toBe(200)
    expect((await a.inviteOf(id)).token).not.toBe(token)
    expect(await db.vote.count({ where: { orbitId: id } })).toBe(1)
    expect((await renew({ votes: 'delete' })).status).toBe(200)
    expect(await db.vote.count({ where: { orbitId: id } })).toBe(0)
  })
})

it('avisos com mais de 7 dias são apagados', async () => {
  const [item] = await makeItems(1)
  await cast(asLia, item!.id, 'LIKE')
  const { match } = await cast(asTeo, item!.id, 'LIKE')
  const createdAt = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000)
  await db.outboxEvent.updateMany({ where: { matchId: match!.id }, data: { createdAt } })
  expect(await purgeOldEvents()).toBeGreaterThanOrEqual(1)
  expect(await db.outboxEvent.count({ where: { matchId: match!.id } })).toBe(0)
  expect(await db.match.count({ where: { id: match!.id } })).toBe(1)
})
