import { FULL_ROUND_MIN } from '@/modules/discovery/votes'
import { readdirSync, readFileSync } from 'node:fs'
import { afterAll, describe, expect, it } from 'vitest'
import { GET as exportRoute } from '@/app/api/account/export/route'
import { POST as planetRoute } from '@/app/api/account/planet/route'
import { findCurrentUser } from '@/modules/identity/current-user'
import { deleteAccount } from '@/modules/identity/deletion'
import { countNewPieces, getAlbum, getPlanets } from '@/modules/planet/planet'
import type { AchievementKey } from '@/modules/planet/rules'
import { getDb } from '@/platform/db'
import { makeItems } from '../support/items'
import { linked, Member, people } from '../support/member'
import { PASSWORD } from '../support/person'

const db = getDb()
afterAll(() => db.$disconnect())

const pair = async () => {
  const [lia, teo] = (await people(2)) as [Member, Member]
  return { lia, teo, orbit: await linked(lia, teo) }
}
const keysOf = async (who: Member) => (await getAlbum(who.id)).earned.map(({ key }) => key)
const wornOf = async (who: Member) =>
  (await getAlbum(who.id)).earned.filter(({ worn }) => worn).map(({ key }) => key)
const change = (who: Member, body: object) => who.send(planetRoute, '/api/account/planet', { body })
const vote = async (who: Member, orbit: string, itemId: string, value = 'LIKE', rest = {}) => {
  const { status, data } = await who.orbit(orbit, 'votes', { body: { itemId, value, ...rest } })
  expect(status).toBe(200)
  return data as { match: { id: string; isNew: boolean } | null; earned: AchievementKey[] }
}
/** Matches prontos no banco: o que importa é o número, não como nasceram. */
const giveMatches = (orbitId: string, ids: string[], completed = 0) =>
  db.match.createMany({
    data: ids.map((itemId, i) => ({
      orbitId,
      itemId,
      experience: i < completed ? ('COMPLETED' as const) : ('PENDING' as const),
    })),
  })
const giveVotes = (orbitId: string, slot: 'A' | 'B', ids: string[]) =>
  db.vote.createMany({ data: ids.map((itemId) => ({ orbitId, slot, itemId, value: 'MAYBE' })) })

describe('conquistas', () => {
  it('o aceite dá a Decolagem aos dois e conta só a de quem aceitou', async () => {
    const [lia, teo] = (await people(2)) as [Member, Member]
    const orbit = await lia.createOrbit()
    expect(await keysOf(lia)).toEqual([])
    const { data } = await teo.join((await lia.inviteOf(orbit)).token)
    expect(data).toEqual({ id: orbit, earned: ['takeoff'] })
    for (const who of [lia, teo]) {
      expect(await keysOf(who)).toEqual(['takeoff'])
      expect(await countNewPieces(who.id)).toBe(1)
    }
  })

  it('o primeiro match dá a Lua aos dois, uma vez, e não se perde ao ser desfeito', async () => {
    const { lia, teo, orbit } = await pair()
    const items = await makeItems(3)
    const [a, b] = [items[0]!.id, items[1]!.id]
    expect(await vote(lia, orbit, a)).toEqual({ match: null, earned: [] })
    expect((await vote(teo, orbit, a)).earned).toEqual(['contact'])
    expect(await keysOf(lia)).toEqual(['takeoff', 'contact'])
    // Repetido, desfeito, refeito ou em outro item: nada de novo.
    expect((await vote(teo, orbit, a)).earned).toEqual([])
    expect((await vote(lia, orbit, a, 'DISLIKE', { endMatch: true })).earned).toEqual([])
    expect((await vote(lia, orbit, a)).earned).toEqual([])
    await vote(lia, orbit, b)
    expect((await vote(teo, orbit, b)).earned).toEqual([])
    await lia.orbit(orbit, 'end')
    for (const who of [lia, teo]) expect(await keysOf(who)).toEqual(['takeoff', 'contact'])
  })

  it('realizar dá a Bandeirinha, e desfazer o realizado não a tira', async () => {
    const { lia, teo, orbit } = await pair()
    const [item] = await makeItems(2)
    await vote(lia, orbit, item!.id)
    await vote(teo, orbit, item!.id)
    const complete = async (completed: boolean) =>
      (await lia.orbit(orbit, 'experience', { body: { itemId: item!.id, completed } })).data
    expect(await complete(true)).toEqual({ earned: ['done'] })
    expect(await complete(false)).toEqual({ earned: [] })
    expect(await complete(true)).toEqual({ earned: [] })
    expect(await keysOf(teo)).toEqual(['takeoff', 'contact', 'done'])
  })

  it('5 e 25 matches e 10 realizados contam na mesma órbita', async () => {
    const { lia, teo, orbit } = await pair()
    const ids = (await makeItems(30)).map(({ id }) => id)
    await giveMatches(orbit, ids.slice(0, 4))
    await vote(lia, orbit, ids[4]!)
    expect((await vote(teo, orbit, ids[4]!)).earned.toSorted()).toEqual(['contact', 'handful'])
    await giveMatches(orbit, ids.slice(5, 24), 9)
    await vote(lia, orbit, ids[24]!)
    expect((await vote(teo, orbit, ids[24]!)).earned.toSorted()).toEqual(['done', 'fullSky'])
    const body = { itemId: ids[0]!, completed: true }
    expect((await teo.orbit(orbit, 'experience', { body })).data.earned).toEqual(['marathon'])
    expect(await keysOf(lia)).toEqual(await keysOf(teo))
  })

  it('temporada e universo são de quem votou, com qualquer voto, e só dela', async () => {
    const { lia, teo, orbit } = await pair()
    // A Volta completa pede um universo de pelo menos 20 itens (ADR 0038).
    const items = await makeItems(FULL_ROUND_MIN)
    for (const [i, { id }] of items.entries())
      await db.item.update({ where: { id }, data: { season: i < 3 ? 1 : 2, episode: i + 1 } })
    const earned = []
    for (const [i, { id }] of items.entries())
      earned.push((await vote(teo, orbit, id, i % 2 ? 'MAYBE' : 'DISLIKE')).earned)
    expect(earned[2]).toEqual(['season'])
    expect(earned.at(-1)).toEqual(['universe'])
    expect(earned.flat()).toHaveLength(2)
    expect(await keysOf(teo)).toEqual(['takeoff', 'season', 'universe'])
    // Os votos dele não completam nada para ela, nem para quem divide outra órbita com ele.
    const [eva] = (await people(1)) as [Member]
    const other = await linked(eva, teo)
    expect((await vote(eva, other, items[0]!.id, 'MAYBE')).earned).toEqual([])
    expect((await vote(lia, orbit, items[0]!.id, 'MAYBE')).earned).toEqual([])
    expect(await keysOf(lia)).toEqual(['takeoff'])
  })

  it('filmes não dão Temporada inteira; Volta completa só com 20 itens', async () => {
    const { lia, orbit } = await pair()
    const few = await makeItems(3)
    for (const { id } of few) expect((await vote(lia, orbit, id, 'MAYBE')).earned).toEqual([])
    const many = await makeItems(FULL_ROUND_MIN)
    const earned = []
    for (const { id } of many) earned.push((await vote(lia, orbit, id, 'MAYBE')).earned)
    expect(earned.flat()).toEqual(['universe'])
  })

  it('sem match, a resposta é igual seja qual for o voto da outra pessoa', async () => {
    const { lia, teo, orbit } = await pair()
    const items = await makeItems(5)
    await vote(teo, orbit, items[0]!.id, 'LIKE')
    await vote(teo, orbit, items[1]!.id, 'MAYBE')
    await vote(teo, orbit, items[2]!.id, 'DISLIKE')
    const replies = new Set()
    for (const { id } of items.slice(0, 4))
      replies.add(JSON.stringify(await vote(lia, orbit, id, 'DISLIKE')))
    expect(replies.size).toBe(1)
  })

  it('a mesma pessoa em várias órbitas ao mesmo tempo ganha uma vez só, sem travar', async () => {
    const [lia, ...others] = (await people(5)) as [Member, ...Member[]]
    const [item] = await makeItems(2)
    const orbits: string[] = []
    for (const other of others) orbits.push(await linked(lia, other))
    for (const [i, other] of others.entries()) await vote(other, orbits[i]!, item!.id)
    const replies = await Promise.all(orbits.map((orbit) => vote(lia, orbit, item!.id)))
    expect(replies.flatMap(({ earned }) => earned)).toEqual(['contact'])
    expect(await keysOf(lia)).toEqual(['takeoff', 'contact'])
  }, 30_000)
})

describe('planeta', () => {
  it('superfície e cor aparecem para os dois; as peças, só para quem as tem', async () => {
    const { lia, teo, orbit } = await pair()
    expect((await change(teo, { surface: 'craters', color: 'cream' })).status).toBe(200)
    await change(lia, { surface: 'bands', color: 'yellow' })
    await change(teo, { key: 'takeoff', worn: true })
    // Na ordem da órbita, igual para os dois, e nada além disto.
    expect(await getPlanets({ orbitId: orbit })).toEqual([
      { surface: 'bands', color: 'yellow' },
      { surface: 'craters', color: 'cream' },
    ])
    expect(await wornOf(teo)).toEqual(['takeoff'])
    expect(await wornOf(lia)).toEqual([])
  })

  it('uma peça na cintura por vez, mesmo com dois aparelhos', async () => {
    const { lia } = await pair()
    await db.achievement.createMany({
      data: ['handful', 'universe', 'contact'].map((key) => ({ userId: lia.id, key })),
    })
    for (const key of ['takeoff', 'contact', 'handful'])
      expect((await change(lia, { key, worn: true })).status).toBe(200)
    expect(await wornOf(lia)).toEqual(['contact', 'handful'])
    for (let round = 0; round < 5; round++) {
      const belt = ['takeoff', 'handful', 'universe']
      const replies = await Promise.all(belt.map((key) => change(lia, { key, worn: true })))
      expect(replies.map(({ status }) => status)).toEqual([200, 200, 200])
      expect(await wornOf(lia)).toHaveLength(2)
    }
  })

  it('não coloca peça que a pessoa não tem, e cada um só mexe no próprio', async () => {
    const { lia, teo } = await pair()
    expect((await change(lia, { key: 'universe', worn: true })).status).toBe(404)
    expect((await change(lia, { key: 'takeoff', worn: true, userId: teo.id })).status).toBe(400)
    expect((await change(new Member(), { key: 'takeoff', worn: true })).status).toBe(401)
    const foreign = await lia.send(planetRoute, '/api/account/planet', {
      body: { key: 'takeoff', worn: true },
      headers: { origin: 'https://outro.example' },
    })
    expect(foreign.status).toBe(403)
    expect([await wornOf(lia), await wornOf(teo)]).toEqual([[], []])
    await change(lia, { seen: ['takeoff'] })
    expect([await countNewPieces(lia.id), await countNewPieces(teo.id)]).toEqual([0, 1])
  })

  it('entra no arquivo da própria pessoa, nunca no da outra, e sai com a conta', async () => {
    const { lia, teo, orbit } = await pair()
    for (const { id } of await makeItems(FULL_ROUND_MIN)) await vote(teo, orbit, id, 'MAYBE')
    await change(teo, { surface: 'islands', color: 'coral' })
    const fileOf = async (who: Member) =>
      (await who.send(exportRoute, '/api/account/export', { method: 'GET' })).text
    const own = JSON.parse(await fileOf(teo))
    expect(own.planet).toEqual({ surface: 'islands', color: 'coral' })
    expect(own.achievements).toEqual([
      { achievement: 'takeoff', onPlanet: false },
      { achievement: 'universe', onPlanet: false },
    ])
    expect(await fileOf(lia)).not.toContain('"universe"')
    const user = (await findCurrentUser(new Headers(teo.headers())))!
    await deleteAccount(user, PASSWORD)
    expect(await db.achievement.count({ where: { userId: teo.id } })).toBe(0)
    expect(await keysOf(lia)).toEqual(['takeoff'])
  })
})

/** Só as concessões da migration, para refazer o dia em que ela chega a quem já usa o app. */
const backfill = () => {
  const folder = readdirSync('prisma/migrations').find((name) => name.endsWith('_planet'))!
  return readFileSync(`prisma/migrations/${folder}/migration.sql`, 'utf8')
    .split(';')
    .filter((part) => part.includes('INSERT INTO'))
}

describe('quem já usava o app', () => {
  it('recebe exatamente o que as regras dariam, como novidade', async () => {
    const rich = await pair()
    const poor = await pair()
    const [waiting] = (await people(1)) as [Member]
    await waiting.createOrbit()
    const ids = (await makeItems(27)).map(({ id }) => id)
    for (const [i, id] of ids.entries())
      await db.item.update({ where: { id }, data: { season: i < 3 ? 1 : 2, episode: i + 1 } })
    await giveMatches(rich.orbit, ids.slice(0, 25), 10)
    await giveVotes(rich.orbit, 'A', ids)
    await giveVotes(rich.orbit, 'B', ids.slice(0, 3))
    // Quatro ativos e um desfeito não são cinco.
    await giveMatches(poor.orbit, ids.slice(0, 5))
    await db.match.update({
      where: { orbitId_itemId: { orbitId: poor.orbit, itemId: ids[0]! } },
      data: { status: 'INACTIVE' },
    })
    await giveVotes(poor.orbit, 'A', ids.slice(0, 2))

    const everyone = { a: rich.lia, b: rich.teo, c: poor.lia, d: waiting }
    const own = { userId: { in: Object.values(everyone).map(({ id }) => id) } }
    const found: Record<string, string[]> = {}
    // Desfeito no fim, e só com estas pessoas: os outros arquivos de teste usam o mesmo banco.
    const undo = new Error('desfaz')
    await expect(
      db.$transaction(async (tx) => {
        await tx.$executeRaw`CREATE TEMP TABLE achievement (LIKE public.achievement INCLUDING ALL)
          ON COMMIT DROP`
        for (const statement of backfill()) await tx.$executeRawUnsafe(statement)
        const rows = await tx.$queryRaw<{ user_id: string; key: string; fresh: boolean }[]>`
          SELECT user_id, key, NOT seen AND NOT worn AS fresh FROM pg_temp.achievement`
        for (const [name, who] of Object.entries(everyone)) {
          const mine = rows.filter((row) => row.user_id === who.id)
          expect(mine.every(({ fresh }) => fresh)).toBe(true)
          found[name] = mine.map(({ key }) => key).toSorted()
        }
        throw undo
      }),
    ).rejects.toBe(undo)
    const shared = ['contact', 'done', 'fullSky', 'handful', 'marathon']
    expect(found).toEqual({
      a: [...shared, 'season', 'takeoff', 'universe'],
      b: [...shared, 'season', 'takeoff'],
      c: ['contact', 'takeoff'],
      d: [],
    })
    // E o que de fato está no banco não mudou.
    expect(await db.achievement.count({ where: own })).toBe(3)
  }, 30_000)
})
