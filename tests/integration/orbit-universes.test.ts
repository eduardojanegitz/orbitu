import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { GET as exportRoute } from '@/app/api/account/export/route'
import { POST as categoryRoute } from '@/app/api/admin/catalog/[id]/category/route'
import { POST as publishRoute } from '@/app/api/admin/catalog/[id]/publish/route'
import { listCatalog } from '@/modules/catalog/admin'
import { currentUniverse } from '@/modules/catalog/choice'
import { FULL_ROUND_MIN } from '@/modules/discovery/votes'
import { getDeck } from '@/modules/discovery/deck'
import { getMatches } from '@/modules/discovery/matches'
import { getMessages } from '@/modules/chat/messages'
import { requireOrbitAccess, type OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'
import { makeItems, publishUniverseOf } from '../support/items'
import { linked, Member, people } from '../support/member'
import { inside } from '../support/staffer'

const db = getDb()
afterAll(() => db.$disconnect())

let lia: Member, teo: Member, ana: Member, bia: Member
let orbit: string, foreign: string, asLia: OrbitAccess, asTeo: OrbitAccess

beforeAll(async () => {
  ;[lia, teo, ana, bia] = (await people(4)) as [Member, Member, Member, Member]
  orbit = await linked(lia, teo)
  foreign = await linked(ana, bia)
  asLia = await requireOrbitAccess(lia.id, orbit)
  asTeo = await requireOrbitAccess(teo.id, orbit)
}, 30_000)

const create = (who: Member, body: object = {}, at = orbit) =>
  who.orbit(at, 'universes', {
    body: { name: 'Restaurantes', description: '', cover: 'plate', ...body },
  })
const addItem = (who: Member, universeId: string, title: string, at = orbit) =>
  who.orbit(at, 'universes/items', { body: { universeId, title, description: '' } })
const vote = (who: Member, itemId: string, value = 'LIKE', at = orbit) =>
  who.orbit(at, 'votes', { body: { itemId, value } })

async function universeWith(who: Member, titles: string[], name = 'Restaurantes', at = orbit) {
  const { data } = await create(who, { name }, at)
  const universeId = data.id as string
  const items: string[] = []
  for (const title of titles)
    items.push((await addItem(who, universeId, title, at)).data.id as string)
  return { universeId, items }
}

describe('universos da órbita', () => {
  it('nasce para os dois, entra na conversa e no seletor só depois do primeiro item', async () => {
    const { data, status } = await create(lia, { name: 'Passeios', cover: 'map' })
    expect(status).toBe(200)
    const universeId = data.id as string
    const stored = await db.universe.findUniqueOrThrow({ where: { id: universeId } })
    expect(stored).toMatchObject({
      source: 'ORBIT',
      kind: 'LIST',
      orbitId: orbit,
      publishedAt: null,
    })
    const choices = async (access: OrbitAccess) =>
      (await currentUniverse({ ...access }))?.choices.map(({ id }) => id) ?? []
    expect(await choices(asTeo)).not.toContain(universeId)
    await addItem(teo, universeId, 'Parque')
    expect(await choices(asLia)).toContain(universeId)
    expect(await choices(asTeo)).toContain(universeId)
    const card = (await getMessages(asTeo)).find(
      ({ kind, text }) => kind === 'UNIVERSE_CREATED' && text === 'Passeios',
    )
    expect(card).toMatchObject({ mine: false, item: null })
  })

  it('outra órbita, o painel e o seletor dos outros não enxergam o universo', async () => {
    const { universeId, items } = await universeWith(lia, ['Pizza'])
    const asAna = await requireOrbitAccess(ana.id, foreign)
    // Um universo público, para o seletor da outra dupla ter o que mostrar mesmo em um banco novo.
    const open = await publishUniverseOf((await makeItems(1))[0]!.id)
    const choices = (await currentUniverse(asAna))?.choices.map(({ id }) => id)
    expect(choices).toContain(open)
    expect(choices).not.toContain(universeId)
    // Por id, de outra órbita: o mesmo 404 de um id que não existe.
    for (const [action, body] of [
      ['universes/items', { universeId, title: 'Invasão', description: '' }],
      ['universes/edit', { universeId, name: 'Outro', description: '', cover: 'star' }],
      ['universes/remove', { universeId }],
      ['universes/items/edit', { itemId: items[0], title: 'Outro', description: '' }],
      ['universes/items/remove', { itemId: items[0] }],
      ['universes/items/move', { itemId: items[0], direction: 'up' }],
      ['universe', { universeId }],
      ['votes', { itemId: items[0], value: 'LIKE' }],
    ] as const) {
      const response = await ana.orbit(foreign, action, { body })
      expect(response.status, action).toBe(404)
    }
    expect(await db.vote.count({ where: { itemId: items[0] } })).toBe(0)
    // O baralho de outra órbita não recebe itens deste universo, nem pedindo pelo id.
    expect((await getDeck(asAna, universeId)).total).toBe(0)
    // No painel, ele não existe.
    expect((await listCatalog()).map(({ id }) => id)).not.toContain(universeId)
    const editor = await inside(['EDITOR'])
    for (const [handler, path, body] of [
      [publishRoute, '/api/admin/catalog/[id]/publish', { published: true }],
      [categoryRoute, '/api/admin/catalog/[id]/category', { categoryId: null }],
    ] as const) {
      const response = await editor.send(
        (request) => handler(request, { params: Promise.resolve({ id: universeId }) }),
        path.replace('[id]', universeId),
        { body },
      )
      expect(response.status).toBe(404)
    }
  })

  it('cada um edita só o que criou; a ordem é dos dois e vale no baralho dos dois', async () => {
    const { universeId, items } = await universeWith(lia, ['Um', 'Dois', 'Três'])
    const theirs = (await addItem(teo, universeId, 'Quatro')).data.id as string
    const edit = (who: Member, itemId: string) =>
      who.orbit(orbit, 'universes/items/edit', { body: { itemId, title: 'Novo', description: '' } })
    expect((await edit(teo, items[0]!)).data).toEqual({ code: 'NOT_YOURS' })
    expect(
      (await teo.orbit(orbit, 'universes/items/remove', { body: { itemId: items[0] } })).data,
    ).toEqual({ code: 'NOT_YOURS' })
    expect(
      (
        await teo.orbit(orbit, 'universes/edit', {
          body: { universeId, name: 'Meu', description: '', cover: 'star' },
        })
      ).data,
    ).toEqual({ code: 'NOT_YOURS' })
    // Editar mantém o voto já dado.
    await vote(lia, theirs, 'MAYBE')
    expect((await edit(teo, theirs)).status).toBe(200)
    expect(await db.vote.count({ where: { itemId: theirs } })).toBe(1)
    // Quem não criou também muda a ordem; no começo da lista, nada muda.
    expect(
      (
        await teo.orbit(orbit, 'universes/items/move', {
          body: { itemId: items[2], direction: 'up' },
        })
      ).status,
    ).toBe(200)
    await teo.orbit(orbit, 'universes/items/move', { body: { itemId: items[0], direction: 'up' } })
    await lia.orbit(orbit, 'universe', { body: { universeId } })
    await teo.orbit(orbit, 'universe', { body: { universeId } })
    const titles = async (access: OrbitAccess) =>
      (await getDeck(access, universeId)).cards.map(({ title }) => title)
    expect(await titles(asTeo)).toEqual(['Um', 'Três', 'Dois', 'Novo'])
    // Lia já votou no último: o baralho dela é o mesmo, sem ele.
    expect(await titles(asLia)).toEqual(['Um', 'Três', 'Dois'])
  })

  it('apagar item com match desfaz o match para os dois, sem texto guardado', async () => {
    const { universeId, items } = await universeWith(lia, ['Sushi', 'Tacos'])
    const [sushi, tacos] = items as [string, string]
    for (const who of [lia, teo]) await vote(who, sushi)
    await vote(teo, tacos, 'DISLIKE')
    expect((await getMatches(asTeo, universeId)).map(({ id }) => id)).toEqual([sushi])
    // A resposta é a mesma com match, com voto ou sem nada.
    for (const itemId of [sushi, tacos])
      expect((await lia.orbit(orbit, 'universes/items/remove', { body: { itemId } })).data).toEqual(
        {},
      )
    expect(await db.vote.count({ where: { itemId: { in: items } } })).toBe(0)
    expect(await db.item.findUnique({ where: { id: tacos } })).toBeNull()
    expect(await db.item.findUniqueOrThrow({ where: { id: sushi } })).toMatchObject({
      title: null,
      originalTitle: '',
      overview: null,
    })
    expect(await db.match.findFirstOrThrow({ where: { itemId: sushi } })).toMatchObject({
      status: 'INACTIVE',
    })
    expect(await getMatches(asTeo, universeId)).toEqual([])
    const card = (await getMessages(asTeo)).find(({ item }) => item?.id === sushi)
    expect(card?.item).toMatchObject({ active: false, removed: true, title: '' })
    expect(JSON.stringify(await getMessages(asTeo))).not.toContain('Sushi')
    // Item apagado não volta a receber voto.
    expect((await vote(teo, sushi)).status).toBe(404)
  })

  it('apagar o universo é de quem criou e leva os itens dos dois', async () => {
    const { universeId, items } = await universeWith(teo, ['Bolo'], 'Doces')
    const theirs = (await addItem(lia, universeId, 'Pudim')).data.id as string
    for (const who of [lia, teo]) await vote(who, theirs)
    await lia.orbit(orbit, 'universe', { body: { universeId } })
    const remove = (who: Member) => who.orbit(orbit, 'universes/remove', { body: { universeId } })
    expect((await remove(lia)).data).toEqual({ code: 'NOT_YOURS' })
    expect((await remove(teo)).status).toBe(200)
    expect(await db.item.findUnique({ where: { id: items[0] } })).toBeNull()
    expect(await db.item.findUniqueOrThrow({ where: { id: theirs } })).toMatchObject({
      title: null,
    })
    // Com um match de pé, a linha fica, sem nome.
    expect(await db.universe.findUniqueOrThrow({ where: { id: universeId } })).toMatchObject({
      title: null,
      originalTitle: '',
    })
    expect((await currentUniverse({ ...asLia }))?.id).not.toBe(universeId)
    const card = (await getMessages(asLia)).find(({ kind }) => kind === 'UNIVERSE_REMOVED')
    expect(card).toMatchObject({ mine: false, text: 'Doces' })
    // Sem match nenhum, o universo sai inteiro.
    const empty = await universeWith(teo, ['Nada'], 'Vazio')
    await teo.orbit(orbit, 'universes/remove', { body: { universeId: empty.universeId } })
    expect(await db.universe.findUnique({ where: { id: empty.universeId } })).toBeNull()
  })

  it('universo da órbita não dá Volta completa', async () => {
    const titles = Array.from({ length: FULL_ROUND_MIN }, (_, i) => `Item ${i}`)
    const { items } = await universeWith(lia, titles, 'Grande')
    for (const itemId of items) expect((await vote(lia, itemId, 'DISLIKE')).status).toBe(200)
    expect(
      await db.achievement.count({
        where: { userId: lia.id, key: { in: ['universe', 'season'] } },
      }),
    ).toBe(0)
  })

  it('limites: nome obrigatório, 80 caracteres e 10 universos por órbita', async () => {
    const [eva, rui] = (await people(2)) as [Member, Member]
    const small = await linked(eva, rui)
    expect((await create(eva, { name: '' }, small)).status).toBe(400)
    expect((await create(eva, { name: 'x'.repeat(81) }, small)).status).toBe(400)
    expect((await create(eva, { cover: 'foto' }, small)).status).toBe(400)
    for (let i = 0; i < 10; i++) expect((await create(rui, {}, small)).status).toBe(200)
    expect((await create(eva, {}, small)).data).toEqual({ code: 'TOO_MANY_UNIVERSES' })
  })

  it('a denúncia leva o que a outra pessoa escreveu, nunca o que é próprio', async () => {
    const { universeId, items } = await universeWith(teo, ['Texto ofensivo'], 'Universo do Teo')
    const mine = (await addItem(lia, universeId, 'Meu item')).data.id as string
    const report = (ids: string[]) =>
      lia.orbit(orbit, 'report', { body: { reason: 'CONTENT', messages: ids } })
    expect((await report([mine])).data).toEqual({ code: 'EXCERPT_GONE' })
    expect((await report([items[0]!, universeId])).status).toBe(200)
    const stored = await db.report.findFirstOrThrow({
      where: { reporterId: lia.id },
      select: { excerpts: { select: { kind: true, text: true }, orderBy: { kind: 'asc' } } },
    })
    expect(stored.excerpts).toEqual([
      { kind: 'UNIVERSE', text: 'Universo do Teo' },
      { kind: 'ITEM', text: 'Texto ofensivo' },
    ])
  })

  it('a exportação leva os universos da órbita, para os dois', async () => {
    await universeWith(lia, ['Livro A'], 'Leituras')
    const fileOf = async (who: Member) =>
      JSON.parse((await who.send(exportRoute, '/api/account/export', { method: 'GET' })).text)
    for (const [who, mine] of [
      [lia, true],
      [teo, false],
    ] as const) {
      const file = await fileOf(who)
      const reading = file.orbits[0].universes.find(
        ({ name }: { name: string }) => name === 'Leituras',
      )
      expect(reading).toMatchObject({
        createdByMe: mine,
        items: [{ title: 'Livro A', addedByMe: mine }],
      })
    }
  })

  it('a órbita apagada leva universos, itens, votos e matches juntos', async () => {
    const [eva, rui] = (await people(2)) as [Member, Member]
    const gone = await linked(eva, rui)
    const { universeId, items } = await universeWith(eva, ['Fim'], 'Fim', gone)
    for (const who of [eva, rui]) await vote(who, items[0]!, 'LIKE', gone)
    await db.orbit.delete({ where: { id: gone } })
    expect(await db.universe.findUnique({ where: { id: universeId } })).toBeNull()
    expect(await db.item.count({ where: { universeId } })).toBe(0)
  })
})
