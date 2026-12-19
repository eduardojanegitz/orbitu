import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { getFavorites } from '@/modules/discovery/favorites'
import { getMatch, getMatches } from '@/modules/discovery/matches'
import { getOwnVotes } from '@/modules/discovery/own-votes'
import { requireOrbitAccess, type OrbitAccess } from '@/modules/orbits/access'
import { savePlan } from '@/modules/planning/plans'
import { toWall } from '@/modules/planning/time'
import { getDb } from '@/platform/db'
import { GET as exportRoute } from '@/app/api/account/export/route'
import { makeItems } from '../support/items'
import { linked, Member, people } from '../support/member'

const db = getDb()
const SP = 'America/Sao_Paulo'
const DAY = 24 * 60 * 60 * 1000
let lia: Member, teo: Member, orbit: string, asLia: OrbitAccess, asTeo: OrbitAccess
let item: string, alone: string

const vote = (who: Member, itemId: string, value: string, rest = {}) =>
  who.orbit(orbit, 'votes', { body: { itemId, value, ...rest } })
const inDays = (days: number, time = '20:00') => ({
  date: toWall(new Date(Date.now() + days * DAY), SP).date,
  time,
  timeZone: SP,
})
const seen = async () => (await getMatch(asLia, item))!
const save = async (who: Member, days: number, revision?: string | null) =>
  who.orbit(orbit, 'plan', {
    body: {
      itemId: item,
      ...inDays(days),
      revision: revision === undefined ? ((await seen()).plan?.revision ?? null) : revision,
    },
  })
const cancel = (who: Member, revision: string) =>
  who.orbit(orbit, 'cancel-plan', { body: { itemId: item, revision } })
const complete = (who: Member, completed: boolean) =>
  who.orbit(orbit, 'experience', { body: { itemId: item, completed } })
const favorite = (who: Member, itemId: string, value = true) =>
  who.orbit(orbit, 'favorite', { body: { itemId, favorite: value } })
const CHANGED = { status: 409, data: { code: 'PLAN_CHANGED' } }

beforeEach(async () => {
  ;[lia, teo] = (await people(2)) as [Member, Member]
  orbit = await linked(lia, teo)
  asLia = await requireOrbitAccess(lia.id, orbit)
  asTeo = await requireOrbitAccess(teo.id, orbit)
  const items = await makeItems(2)
  item = items[0]!.id
  alone = items[1]!.id
  await vote(lia, item, 'LIKE')
  await vote(teo, item, 'LIKE')
  // Só Téo curtiu: para Lia, é igual a um item que não existe.
  await vote(teo, alone, 'LIKE')
}, 30_000)
afterAll(() => db.$disconnect())

describe('planos', () => {
  it('qualquer um marca, muda e desmarca, e os dois veem o mesmo, sem autor nem fuso', async () => {
    expect((await save(lia, 2)).status).toBe(200)
    const first = await seen()
    expect(first).toMatchObject({ experience: 'PLANNED', active: true })
    expect(Object.keys(first.plan!).sort()).toEqual(['remind', 'revision', 'startsAt'])
    expect(await getMatch(asTeo, item)).toEqual(first)
    expect(await getMatches(asTeo)).toEqual(await getMatches(asLia))

    expect((await save(teo, 3)).status).toBe(200)
    const second = await seen()
    expect(second.plan!.startsAt.getTime() - first.plan!.startsAt.getTime()).toBe(DAY)
    expect(second.plan!.revision).not.toBe(first.plan!.revision)

    expect((await cancel(lia, second.plan!.revision)).status).toBe(200)
    expect(await seen()).toMatchObject({ experience: 'PENDING', plan: null })
    expect((await cancel(lia, second.plan!.revision)).status).toBe(200)
  })

  it('duas mudanças ao mesmo tempo: uma vale e a outra é avisada', async () => {
    for (let round = 0; round < 5; round++) {
      const revision = (await seen()).plan?.revision ?? null
      const results = await Promise.all([
        save(lia, 10 + round, revision),
        save(teo, 30 + round, revision),
      ])
      expect(results.map(({ status }) => status).sort()).toEqual([200, 409])
      const [winner, loser] = results[0]!.status === 200 ? [10, 1] : [30, 0]
      expect(results[loser]).toMatchObject(CHANGED)
      expect(toWall((await seen()).plan!.startsAt, SP).date).toBe(inDays(winner + round).date)
    }
  })

  it('quem está com a tela velha não apaga, não ressuscita nem desmarca a mudança da outra', async () => {
    expect(await save(teo, 2, crypto.randomUUID())).toMatchObject(CHANGED)
    await save(lia, 2)
    const old = (await seen()).plan!.revision
    // Téo ainda vê "sem data".
    expect(await save(teo, 5, null)).toMatchObject(CHANGED)
    await save(teo, 6)
    expect(await cancel(lia, old)).toMatchObject(CHANGED)
    await cancel(teo, (await seen()).plan!.revision)
    expect(await save(lia, 4, old)).toMatchObject(CHANGED)
    expect((await seen()).plan).toBeNull()
  })

  it('repetir o mesmo envio não gera conflito nem mudança', async () => {
    await save(lia, 2, null)
    const before = await seen()
    expect((await save(lia, 2, null)).status).toBe(200)
    expect(await seen()).toEqual(before)
  })

  it('recusa passado, futuro distante, hora que não existe e fuso inventado', async () => {
    const plan = (body: object) =>
      lia.orbit(orbit, 'plan', { body: { itemId: item, ...inDays(2), revision: null, ...body } })
    for (const days of [-1, 800])
      expect(await save(lia, days)).toMatchObject({ status: 400, data: { code: 'PLAN_TIME' } })
    for (const wrong of [
      { timeZone: 'Marte/Olimpo' },
      { time: '24:00' },
      { date: '2027-02-30' },
      { revision: undefined },
    ])
      expect((await plan(wrong)).status).toBe(400)
    await expect(
      savePlan(
        asLia,
        {
          itemId: item,
          date: '2027-03-14',
          time: '02:30',
          timeZone: 'America/New_York',
          revision: null,
        },
        Date.parse('2027-03-01T00:00:00Z'),
      ),
    ).rejects.toMatchObject({ code: 'PLAN_TIME' })
    expect((await seen()).plan).toBeNull()
  })

  it('realizado vale para os dois, e desfazer devolve o plano', async () => {
    await save(lia, 2)
    const { plan } = await seen()
    expect((await complete(teo, true)).status).toBe(200)
    expect((await complete(lia, true)).status).toBe(200)
    expect(await seen()).toMatchObject({ experience: 'COMPLETED', plan: null })
    expect(await save(lia, 3, null)).toMatchObject(CHANGED)
    expect(await cancel(lia, plan!.revision)).toMatchObject(CHANGED)
    await complete(lia, false)
    expect(await seen()).toMatchObject({ experience: 'PLANNED', plan })
    await cancel(lia, plan!.revision)
    await complete(lia, true)
    await complete(teo, false)
    expect(await seen()).toMatchObject({ experience: 'PENDING', plan: null })
  })

  it('sem match, a resposta é a de um item que não existe', async () => {
    const answers = []
    for (const itemId of [alone, crypto.randomUUID()]) {
      const body = { itemId, ...inDays(2), revision: null, favorite: true, completed: true }
      for (const action of ['plan', 'experience', 'favorite'])
        answers.push(await lia.orbit(orbit, action, { body }))
      answers.push(
        await lia.orbit(orbit, 'cancel-plan', {
          body: { itemId, revision: crypto.randomUUID() },
        }),
      )
      expect(await getMatch(asLia, itemId)).toBeNull()
    }
    for (const answer of answers)
      expect(answer).toMatchObject({ status: 404, data: { code: 'ITEM_NOT_FOUND' } })
    expect(answers.slice(0, 4).map(({ data }) => data)).toEqual(
      answers.slice(4).map(({ data }) => data),
    )
  })
})

describe('match desfeito', () => {
  const planned = async () => (await getOwnVotes(asLia, (await slug())!))[0]!.planned
  const slug = async () =>
    (await db.item.findUnique({ where: { id: item }, include: { universe: true } }))?.universe.slug

  it('com plano, pede a segunda confirmação e desmarca', async () => {
    expect(await planned()).toBe(false)
    await save(lia, 2)
    expect(await planned()).toBe(true)
    expect(await vote(lia, item, 'MAYBE')).toMatchObject({ data: { code: 'MATCH_WOULD_END' } })
    expect(await vote(lia, item, 'MAYBE', { endMatch: true })).toMatchObject({
      status: 409,
      data: { code: 'PLAN_WOULD_END' },
    })
    expect((await seen()).plan).not.toBeNull()
    expect((await vote(lia, item, 'MAYBE', { endMatch: true, endPlan: true })).status).toBe(200)
    expect(await seen()).toMatchObject({ active: false, experience: 'PENDING', plan: null })
    for (const act of [save(teo, 3, null), complete(teo, true)])
      expect(await act).toMatchObject({ status: 409, data: { code: 'MATCH_INACTIVE' } })
    // Refeito, volta sem data.
    await vote(lia, item, 'LIKE')
    expect(await seen()).toMatchObject({ active: true, experience: 'PENDING', plan: null })
    expect(await db.plan.count({ where: { match: { orbitId: orbit } } })).toBe(0)
  })

  it('o que já foi realizado continua registrado', async () => {
    await complete(lia, true)
    expect((await vote(teo, item, 'DISLIKE', { endMatch: true })).status).toBe(200)
    expect(await seen()).toMatchObject({ active: false, experience: 'COMPLETED' })
    await vote(teo, item, 'LIKE')
    expect(await seen()).toMatchObject({ active: true, experience: 'COMPLETED' })
  })

  it('marcar e desfazer ao mesmo tempo nunca deixa plano em match inativo', async () => {
    for (let round = 0; round < 5; round++) {
      const revision = (await seen()).plan?.revision ?? null
      await Promise.all([
        save(lia, 2 + round, revision),
        vote(teo, item, 'MAYBE', { endMatch: true, endPlan: true }),
      ])
      expect(await seen()).toMatchObject({ active: false, experience: 'PENDING', plan: null })
      await vote(teo, item, 'LIKE')
    }
  })
})

describe('favoritos e dados', () => {
  it('são só de quem marca, e nada muda para a outra pessoa', async () => {
    const before = JSON.stringify([await getMatches(asTeo), await getMatch(asTeo, item)])
    for (const value of [true, true]) expect((await favorite(lia, item, value)).status).toBe(200)
    expect(await getFavorites(asLia)).toEqual(new Set([item]))
    expect(await getFavorites(asTeo)).toEqual(new Set())
    expect(JSON.stringify([await getMatches(asTeo), await getMatch(asTeo, item)])).toBe(before)
    // Desfazer o match não tira o favorito.
    await vote(teo, item, 'MAYBE', { endMatch: true })
    expect((await getFavorites(asLia)).size).toBe(1)
    for (const value of [false, false]) expect((await favorite(lia, item, value)).status).toBe(200)
    expect((await getFavorites(asLia)).size).toBe(0)
  })

  it('o arquivo traz o plano e só os próprios favoritos', async () => {
    await save(teo, 2)
    await favorite(teo, item)
    const of = async (who: Member) =>
      (await who.send(exportRoute, '/api/account/export', { method: 'GET' })).data.matches
    const plannedFor = (await seen()).plan!.startsAt.toISOString()
    expect(await of(teo)).toMatchObject([{ experience: 'PLANNED', plannedFor, myFavorite: true }])
    expect(await of(lia)).toMatchObject([{ experience: 'PLANNED', plannedFor, myFavorite: false }])
    expect(JSON.stringify(await of(lia))).not.toMatch(/timeZone|Sao_Paulo|slot/)
  })

  it('quem sai leva os favoritos, e a órbita apagada leva os planos', async () => {
    await save(lia, 2)
    await favorite(lia, item)
    await favorite(teo, item)
    await db.orbitMember.deleteMany({ where: { orbitId: orbit, userId: lia.id } })
    expect(await db.favorite.count({ where: { orbitId: orbit } })).toBe(1)
    const { id } = await db.match.findFirstOrThrow({ where: { orbitId: orbit } })
    await db.orbit.delete({ where: { id: orbit } })
    expect(await db.plan.count({ where: { matchId: id } })).toBe(0)
    expect(await db.favorite.count({ where: { orbitId: orbit } })).toBe(0)
  })
})
