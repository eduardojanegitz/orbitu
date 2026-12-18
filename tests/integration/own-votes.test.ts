import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getOwnVotes } from '@/modules/discovery/own-votes'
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
