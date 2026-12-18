import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getOwnVotes } from '@/modules/discovery/own-votes'
import { getMatches } from '@/modules/discovery/matches'
import { castVote } from '@/modules/discovery/votes'
import { requireOrbitAccess, type OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'
import { makeItems } from '../support/items'
import { linked, Member, people } from '../support/member'

const db = getDb()
let asLia: OrbitAccess, asTeo: OrbitAccess, slug: string
let items: { id: string }[]

beforeAll(async () => {
  const [lia, teo] = (await people(2)) as [Member, Member]
  const orbit = await linked(lia, teo)
  asLia = await requireOrbitAccess(lia.id, orbit)
  asTeo = await requireOrbitAccess(teo.id, orbit)
  items = await makeItems(4)
  for (const [i, { id }] of items.entries())
    await db.item.update({ where: { id }, data: { season: i < 2 ? 1 : 2, episode: i } })
  slug = (
    await db.item.findUniqueOrThrow({ where: { id: items[0]!.id }, include: { universe: true } })
  ).universe.slug
}, 30_000)
afterAll(() => db.$disconnect())

const cast = (who: OrbitAccess, i: number, value: 'LIKE' | 'DISLIKE' | 'MAYBE', endMatch = false) =>
  castVote(who, { itemId: items[i]!.id, value, endMatch })
const brief = async (who: OrbitAccess, filter?: Parameters<typeof getOwnVotes>[2]) =>
  (await getOwnVotes(who, slug, filter)).map(({ id, value, matched }) => [
    items.findIndex((item) => item.id === id),
    value,
    matched,
  ])

describe('os matches da órbita', () => {
  it('são iguais para os dois, sem hora, autor nem voto', async () => {
    const [one, two] = await makeItems(2)
    const like = (who: OrbitAccess, itemId: string) =>
      castVote(who, { itemId, value: 'LIKE', endMatch: false })
    await like(asLia, one!.id)
    expect(await getMatches(asLia)).toEqual([])
    expect(await getMatches(asTeo)).toEqual([])
    await like(asTeo, one!.id)
    await like(asTeo, two!.id)
    await like(asLia, two!.id)
    const seen = []
    for (const [who, value] of [
      [asLia, 'MAYBE'],
      [asTeo, 'DISLIKE'],
    ] as const) {
      await castVote(who, { itemId: one!.id, value, endMatch: true })
      const lists = await Promise.all([getMatches(asLia), getMatches(asTeo)])
      expect(lists[0]).toEqual(lists[1])
      expect(lists[0].map(({ id, active }) => [id, active])).toEqual([
        [two!.id, true],
        [one!.id, false],
      ])
      seen.push(JSON.stringify(lists[0]))
      await castVote(asLia, { itemId: one!.id, value: 'LIKE', endMatch: false })
      await castVote(asTeo, { itemId: one!.id, value: 'LIKE', endMatch: false })
      // Volta ao estado anterior, com o outro match mais recente.
      await castVote(asLia, { itemId: two!.id, value: 'MAYBE', endMatch: true })
      await like(asLia, two!.id)
    }
    // Quem desfez e com qual voto: a lista fica idêntica.
    expect(seen[0]).toBe(seen[1])
    expect(Object.keys((await getMatches(asLia))[0]!).sort()).toEqual([
      'active',
      'episode',
      'experience',
      'id',
      'image',
      'plan',
      'season',
      'title',
      'titleLanguage',
    ])
  })
})

describe('os próprios votos', () => {
  it('traz só os da pessoa, na ordem do catálogo, com filtros', async () => {
    await cast(asLia, 3, 'MAYBE')
    await cast(asLia, 2, 'DISLIKE')
    await cast(asLia, 0, 'LIKE')
    expect(await brief(asTeo)).toEqual([])
    expect(await brief(asLia)).toEqual([
      [0, 'LIKE', false],
      [2, 'DISLIKE', false],
      [3, 'MAYBE', false],
    ])
    expect(await brief(asLia, { value: 'MAYBE' })).toEqual([[3, 'MAYBE', false]])
    expect(await brief(asLia, { season: 1 })).toEqual([[0, 'LIKE', false]])
  })

  it('nenhum voto da outra pessoa altera a lista, a não ser pelo match', async () => {
    const before = JSON.stringify(await getOwnVotes(asLia, slug))
    await cast(asTeo, 0, 'MAYBE')
    await cast(asTeo, 0, 'DISLIKE')
    await cast(asTeo, 2, 'LIKE')
    await cast(asTeo, 3, 'LIKE')
    expect(JSON.stringify(await getOwnVotes(asLia, slug))).toBe(before)
    await cast(asTeo, 0, 'LIKE')
    expect((await brief(asLia))[0]).toEqual([0, 'LIKE', true])
  })

  it('match desfeito: a lista de quem manteve o like não diz qual foi o novo voto', async () => {
    const seen = []
    for (const value of ['MAYBE', 'DISLIKE'] as const) {
      await cast(asTeo, 0, 'LIKE')
      await cast(asTeo, 0, value, true)
      seen.push(JSON.stringify(await getOwnVotes(asLia, slug)))
    }
    expect(seen[0]).toBe(seen[1])
    expect((await brief(asLia))[0]).toEqual([0, 'LIKE', false])
  })
})
