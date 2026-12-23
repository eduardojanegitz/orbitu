import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getDeck } from '@/modules/discovery/deck'
import { castVote } from '@/modules/discovery/votes'
import { requireOrbitAccess, type OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'
import { makeItems, publishUniverseOf } from '../support/items'
import { linked, Member, people } from '../support/member'

const db = getDb()
let lia: Member, teo: Member, asLia: OrbitAccess, asTeo: OrbitAccess, slug: string

beforeAll(async () => {
  ;[lia, teo] = (await people(2)) as [Member, Member]
  const orbit = await linked(lia, teo)
  asLia = await requireOrbitAccess(lia.id, orbit)
  asTeo = await requireOrbitAccess(teo.id, orbit)
  const items = await makeItems(40)
  slug = (await db.item.findUniqueOrThrow({ where: { id: items[0]!.id } })).universeId
  for (const [i, { id }] of items.entries())
    await db.item.update({ where: { id }, data: { season: i < 10 ? 1 : 2, episode: i } })
}, 30_000)
afterAll(() => db.$disconnect())

const ids = async (access: OrbitAccess, season?: number) =>
  (await getDeck(access, slug, { season })).cards.map(({ id }) => id)

describe('baralho', () => {
  it('a ordem é estável para a pessoa, diferente entre as duas e não é a do catálogo', async () => {
    const mine = await ids(asLia)
    expect(mine).toHaveLength(12)
    expect(await ids(asLia)).toEqual(mine)
    expect(await ids(asTeo)).not.toEqual(mine)
    const { cards } = await getDeck(asLia, slug)
    const episodes = cards.map(({ episode }) => episode!)
    expect(episodes).not.toEqual([...episodes].sort((a, b) => a - b))
  })

  it('votando até o fim, cada item aparece uma vez, e a outra pessoa não muda nada', async () => {
    const theirs = await getDeck(asTeo, slug)
    const seen: string[] = []
    for (;;) {
      const { cards, voted, total } = await getDeck(asLia, slug)
      expect([voted, total]).toEqual([seen.length, 40])
      if (!cards.length) break
      // Uma parte da mão, como quando a tela busca mais antes de acabar.
      for (const { id } of cards.slice(0, 7)) {
        await castVote(asLia, { itemId: id, value: 'MAYBE', endMatch: false })
        seen.push(id)
      }
    }
    expect(new Set(seen).size).toBe(40)
    expect(await getDeck(asTeo, slug)).toEqual(theirs)
  }, 30_000)

  it('filtra por temporada, com a contagem dela', async () => {
    const { cards, total, voted } = await getDeck(asTeo, slug, { season: 1 })
    expect([cards.length, total, voted]).toEqual([10, 10, 0])
    expect(cards.every(({ season }) => season === 1)).toBe(true)
  })

  it('a rota devolve só cards e contagem da própria pessoa', async () => {
    const universeId = await publishUniverseOf(
      slug && (await db.item.findFirstOrThrow({ where: { universeId: slug } })).id,
    )
    expect((await teo.orbit(asTeo.orbitId, 'universe', { body: { universeId } })).status).toBe(200)
    const reply = await teo.orbit(asTeo.orbitId, 'deck', { method: 'GET' })
    expect(reply.data.total).toBe(40)
    expect(reply.status).toBe(200)
    expect(Object.keys(reply.data).sort()).toEqual(['cards', 'total', 'voted'])
    expect(reply.headers.get('cache-control')).toBe('private, no-store')
    expect(reply.text).not.toMatch(/LIKE|MAYBE|slot|userId/)
  })
})
