import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { POST as addRoute } from '@/app/api/admin/catalog/add/route'
import { POST as syncRoute } from '@/app/api/admin/catalog/[id]/sync/route'
import { currentUniverse } from '@/modules/catalog/choice'
import { READY } from '@/modules/catalog/ready'
import { addUniverse, nextDue, syncUniverse } from '@/modules/catalog/sync'
import { getDeck } from '@/modules/discovery/deck'
import { castVote } from '@/modules/discovery/votes'
import { requireOrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'
import { linked, people, type Member } from '../support/member'
import { inside } from '../support/staffer'

const db = getDb()
// Só este arquivo cria estes universos no banco de integração.
const OURS = { slug: { in: ['viagens', 'comidas', 'programas', 'jogos'] } }
const clean = async () => {
  await db.vote.deleteMany({ where: { item: { universe: OURS } } })
  await db.match.deleteMany({ where: { item: { universe: OURS } } })
  await db.universe.deleteMany({ where: OURS })
}
beforeEach(clean)
afterAll(async () => {
  await clean()
  await db.$disconnect()
})

describe('universos escritos por nós', () => {
  it('nascem ocultos e completos, sem TMDB, e sincronizar de novo não muda nada', async () => {
    const { id } = await addUniverse('TRIPS')
    expect(await db.universe.findUniqueOrThrow({ where: { id } })).toMatchObject({
      slug: 'viagens',
      source: 'ORBITU',
      title: 'Viagens',
      publishedAt: null,
      syncedAt: expect.any(Date),
    })
    const items = await db.item.findMany({ where: { universeId: id } })
    expect(items).toHaveLength(READY.TRIPS.items.length)
    expect(items.find(({ externalId }) => externalId === 'foz-do-iguacu')).toMatchObject({
      title: 'Foz do Iguaçu',
      originalLanguage: 'pt',
      imagePath: 'cover:waterfall',
      tags: ['brazil'],
    })
    expect(await syncUniverse(id)).toMatchObject({ created: 0, updated: 0, unchanged: 60 })
    // Texto corrigido no arquivo chega ao item, com o mesmo id e os mesmos votos.
    await db.item.update({ where: { id: items[0]!.id }, data: { overview: 'Frase antiga.' } })
    expect(await syncUniverse(id)).toMatchObject({ created: 0, updated: 1 })
    await expect(addUniverse('TRIPS')).rejects.toMatchObject({ code: 'ALREADY_IN_CATALOG' })
    // A renovação diária é uma regra do TMDB: ela nunca os escolhe.
    await db.universe.update({ where: { id }, data: { syncedAt: new Date(0) } })
    expect(await nextDue(Date.now(), { id })).toBeNull()
  })

  it('o painel adiciona e sincroniza mesmo sem o token do TMDB', async () => {
    const editor = await inside(['EDITOR'])
    const added = await editor.send(
      (request) => addRoute(request, { params: Promise.resolve({}) }),
      '/api/admin/catalog/add',
      { body: { kind: 'FOODS' } },
    )
    expect(added.status).toBe(200)
    const id = added.data.id as string
    const synced = await editor.send(
      (request) => syncRoute(request, { params: Promise.resolve({ id }) }),
      `/api/admin/catalog/${id}/sync`,
      { body: {} },
    )
    expect(synced.status).toBe(200)
    expect(await db.item.count({ where: { universeId: id } })).toBe(60)
  })

  it('aparecem depois de publicados, com filtros próprios, e dão match', async () => {
    const [lia, teo] = (await people(2)) as [Member, Member]
    const orbit = await linked(lia, teo)
    const [asLia, asTeo] = await Promise.all(
      [lia, teo].map(({ id }) => requireOrbitAccess(id, orbit)),
    )
    const { id } = await addUniverse('FOODS')
    const choose = () => lia.orbit(orbit, 'universe', { body: { universeId: id } })
    expect((await choose()).status).toBe(404)
    await db.universe.update({ where: { id }, data: { publishedAt: new Date() } })
    expect((await choose()).status).toBe(200)
    const chosen = (await currentUniverse({ ...asLia! }))!
    expect(chosen).toMatchObject({ slug: 'comidas', cover: 'plate', seasons: [] })
    expect(chosen.tags.toSorted()).toEqual(['cook', 'order', 'out'])
    const deck = await getDeck(asLia!, id, { tag: 'cook' })
    expect(deck.total).toBe(READY.FOODS.items.filter(({ tags }) => tags.includes('cook')).length)
    const card = deck.cards[0]!
    expect(card).toMatchObject({ form: 'food', titleLanguage: null, overviewLanguage: null })
    expect(card.image).toMatch(/^cover:/)
    const like = { itemId: card.id, value: 'LIKE', endMatch: false } as const
    expect((await castVote(asLia!, like)).match).toBeNull()
    expect((await castVote(asTeo!, like)).match).toMatchObject({ isNew: true })
  }, 30_000)

  it.each([
    ['OUTINGS', 'programas', 'outing', 'ticket', ['free', 'home', 'outside']],
    ['GAMES', 'jogos', 'game', 'dice', ['screen', 'table']],
  ] as const)('%s tem capa, etiqueta e filtros próprios', async (kind, slug, form, cover, tags) => {
    const [lia, teo] = (await people(2)) as [Member, Member]
    const orbit = await linked(lia, teo)
    const access = await requireOrbitAccess(lia.id, orbit)
    const { id } = await addUniverse(kind)
    await db.universe.update({ where: { id }, data: { publishedAt: new Date() } })
    expect((await lia.orbit(orbit, 'universe', { body: { universeId: id } })).status).toBe(200)
    const chosen = (await currentUniverse({ ...access }))!
    expect(chosen).toMatchObject({ slug, cover, seasons: [] })
    expect(chosen.tags.toSorted()).toEqual(tags)
    for (const tag of tags) {
      const deck = await getDeck(access, id, { tag })
      const own = READY[kind].items.filter((item) => (item.tags as string[]).includes(tag))
      expect(deck.total, tag).toBe(own.length)
      expect(deck.cards[0]).toMatchObject({ form, titleLanguage: null })
    }
  })
})
