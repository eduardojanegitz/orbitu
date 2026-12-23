import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { POST as addRoute } from '@/app/api/admin/catalog/add/route'
import { POST as categoryRoute } from '@/app/api/admin/catalog/[id]/category/route'
import { POST as publishRoute } from '@/app/api/admin/catalog/[id]/publish/route'
import { POST as syncRoute } from '@/app/api/admin/catalog/[id]/sync/route'
import { POST as searchRoute } from '@/app/api/admin/catalog/search/route'
import { POST as createRoute } from '@/app/api/admin/categories/route'
import { POST as renameRoute } from '@/app/api/admin/categories/[id]/route'
import { POST as moveRoute } from '@/app/api/admin/categories/[id]/move/route'
import { GET as exportRoute } from '@/app/api/account/export/route'
import { currentUniverse } from '@/modules/catalog/choice'
import { getMatches } from '@/modules/discovery/matches'
import { castVote } from '@/modules/discovery/votes'
import { requireOrbitAccess, type OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'
import { makeItems, publishUniverseOf } from '../support/items'
import { linked, Member, people } from '../support/member'
import { inside, staffer, type Staffer } from '../support/staffer'

const db = getDb()
afterAll(() => db.$disconnect())

type Handler = (request: Request, context: { params: Promise<{ id: string }> }) => Promise<Response>
const post = (who: Member, handler: Handler, path: string, body: object = {}, id = '') =>
  who.send(
    (request) => handler(request, { params: Promise.resolve({ id }) }),
    path.replace('[id]', id),
    { body },
  )

let lia: Member, teo: Member, orbit: string, asLia: OrbitAccess, asTeo: OrbitAccess
let first: string, second: string, items: { id: string }[]

beforeAll(async () => {
  ;[lia, teo] = (await people(2)) as [Member, Member]
  orbit = await linked(lia, teo)
  asLia = await requireOrbitAccess(lia.id, orbit)
  asTeo = await requireOrbitAccess(teo.id, orbit)
  items = await makeItems(3)
  first = await publishUniverseOf(items[0]!.id)
  second = await publishUniverseOf((await makeItems(2))[0]!.id)
}, 30_000)

const choose = (who: Member, universeId: string) =>
  who.orbit(orbit, 'universe', { body: { universeId } })
// `currentUniverse` guarda o resultado por pedido; nos testes cada leitura é um pedido novo.
const now = async (access: OrbitAccess) => (await currentUniverse({ ...access }))?.id

describe('universo de cada pessoa', () => {
  it('a escolha é só de quem escolheu e não muda nada para a outra pessoa', async () => {
    expect((await choose(lia, first)).status).toBe(200)
    expect((await choose(teo, first)).status).toBe(200)
    const before = (await teo.orbit(orbit, 'deck', { method: 'GET' })).text
    expect((await choose(lia, second)).status).toBe(200)
    expect(await now(asLia)).toBe(second)
    expect(await now(asTeo)).toBe(first)
    expect((await teo.orbit(orbit, 'deck', { method: 'GET' })).text).toBe(before)
    // A exportação leva só a escolha de quem exporta.
    const fileOf = async (who: Member) =>
      JSON.parse((await who.send(exportRoute, '/api/account/export', { method: 'GET' })).text)
    const slugOf = async (id: string) =>
      (await db.universe.findUniqueOrThrow({ where: { id } })).slug
    const [own, theirs] = [await fileOf(lia), await slugOf(first)]
    expect(own.orbits[0].chosenUniverse.slug).toBe(await slugOf(second))
    expect(JSON.stringify(own)).not.toContain(theirs)
  })

  it('só universos publicados; id qualquer recebe 404 e não muda nada', async () => {
    await choose(lia, first)
    const hidden = (await makeItems(1))[0]!
    const { universeId } = await db.item.findUniqueOrThrow({ where: { id: hidden.id } })
    for (const id of [universeId, crypto.randomUUID()])
      expect((await choose(lia, id)).status).toBe(404)
    expect((await choose(lia, 'nada')).status).toBe(400)
    expect(await now(asLia)).toBe(first)
  })

  it('ocultar tira do seletor, mas votos e matches continuam', async () => {
    const hidden = await makeItems(1)
    const universeId = await publishUniverseOf(hidden[0]!.id)
    await choose(lia, universeId)
    for (const who of [asLia, asTeo])
      await castVote(who, { itemId: hidden[0]!.id, value: 'LIKE', endMatch: false })
    await db.universe.update({ where: { id: universeId }, data: { publishedAt: null } })
    expect(await now(asLia)).not.toBe(universeId)
    expect((await getMatches(asLia, universeId)).map(({ id }) => id)).toEqual([hidden[0]!.id])
    expect((await getMatches(asLia)).map(({ id }) => id)).toContain(hidden[0]!.id)
  })
})

describe('catálogo no painel', () => {
  let editor: Staffer
  beforeAll(async () => {
    editor = await inside(['EDITOR'])
  })

  it('sem o papel de Editor, ou sem passar pela porta, tudo é 404 e fica registrado', async () => {
    const mod = await inside(['MODERATION'])
    const outside = await staffer(['EDITOR'])
    const id = crypto.randomUUID()
    for (const who of [lia, mod, outside]) {
      expect((await post(who, searchRoute, '/api/admin/catalog/search', {})).status).toBe(404)
      expect((await post(who, addRoute, '/api/admin/catalog/add', {})).status).toBe(404)
      for (const [handler, path] of [
        [syncRoute, '/api/admin/catalog/[id]/sync'],
        [publishRoute, '/api/admin/catalog/[id]/publish'],
        [categoryRoute, '/api/admin/catalog/[id]/category'],
        [renameRoute, '/api/admin/categories/[id]'],
        [moveRoute, '/api/admin/categories/[id]/move'],
      ] as const)
        expect((await post(who, handler, path, {}, id)).status).toBe(404)
      expect((await post(who, createRoute, '/api/admin/categories', { name: 'X' })).status).toBe(
        404,
      )
    }
    expect(
      await db.auditEntry.count({
        where: { actorId: mod.id, outcome: 'REFUSED', action: 'panel.denied' },
      }),
    ).toBe(8)
  })

  it('publicar pede sincronização e categoria; ocultar volta atrás; tudo registrado', async () => {
    const [item] = await makeItems(2)
    const { universeId: id } = await db.item.findUniqueOrThrow({ where: { id: item!.id } })
    const publish = (published: boolean) =>
      post(editor, publishRoute, '/api/admin/catalog/[id]/publish', { published }, id)
    expect((await publish(true)).data).toEqual({ code: 'NOT_READY' })
    await db.universe.update({ where: { id }, data: { syncedAt: new Date() } })
    expect((await publish(true)).data).toEqual({ code: 'NOT_READY' })
    const films = await db.category.findUniqueOrThrow({ where: { name: 'Filmes' } })
    const assign = await post(
      editor,
      categoryRoute,
      '/api/admin/catalog/[id]/category',
      { categoryId: films.id },
      id,
    )
    expect(assign.status).toBe(200)
    expect((await publish(true)).status).toBe(200)
    expect((await publish(true)).data).toEqual({ code: 'NOTHING_TO_CHANGE' })
    expect((await db.universe.findUniqueOrThrow({ where: { id } })).publishedAt).not.toBeNull()
    expect((await publish(false)).status).toBe(200)
    expect((await db.universe.findUniqueOrThrow({ where: { id } })).publishedAt).toBeNull()
    const log = await db.auditEntry.findMany({
      where: { actorId: editor.id, targetId: id, outcome: 'DONE' },
      orderBy: { createdAt: 'asc' },
      select: { action: true, detail: true },
    })
    expect(log).toEqual([
      { action: 'catalog.category', detail: films.id },
      { action: 'catalog.publish', detail: null },
      { action: 'catalog.hide', detail: null },
    ])
  })

  it('sem token do TMDB, buscar, adicionar e sincronizar avisam em vez de falhar calados', async () => {
    const search = await post(editor, searchRoute, '/api/admin/catalog/search', {
      kind: 'TV_SERIES',
      query: 'teste',
    })
    expect(search).toMatchObject({ status: 503, data: { code: 'TMDB_NOT_CONFIGURED' } })
    const add = await post(editor, addRoute, '/api/admin/catalog/add', {
      kind: 'MOVIE_COLLECTION',
      tmdbId: 1,
    })
    expect(add.data).toEqual({ code: 'TMDB_NOT_CONFIGURED' })
    // Lista pronta não leva número; coleção e série não vivem sem ele.
    const picks = await post(editor, addRoute, '/api/admin/catalog/add', { kind: 'MOVIE_PICKS' })
    expect(picks.data).toEqual({ code: 'TMDB_NOT_CONFIGURED' })
    expect(
      (await post(editor, addRoute, '/api/admin/catalog/add', { kind: 'TV_SERIES' })).status,
    ).toBe(400)
    expect((await post(editor, searchRoute, '/api/admin/catalog/search', {})).status).toBe(400)
  })

  it('categorias: criar, renomear, mudar a ordem, sem nome repetido', async () => {
    const name = `Animações ${crypto.randomUUID().slice(0, 8)}`
    const created = await post(editor, createRoute, '/api/admin/categories', { name })
    expect(created.status).toBe(200)
    const id = created.data.id as string
    expect((await post(editor, createRoute, '/api/admin/categories', { name })).data).toEqual({
      code: 'CATEGORY_EXISTS',
    })
    const renamed = `${name} 2`
    expect(
      (await post(editor, renameRoute, '/api/admin/categories/[id]', { name: renamed }, id)).status,
    ).toBe(200)
    const before = (await db.category.findUniqueOrThrow({ where: { id } })).position
    const move = (direction: string) =>
      post(editor, moveRoute, '/api/admin/categories/[id]/move', { direction }, id)
    expect((await move('up')).status).toBe(200)
    expect((await db.category.findUniqueOrThrow({ where: { id } })).position).toBeLessThan(before)
    expect((await move('sideways')).status).toBe(400)
    const actions = await db.auditEntry.findMany({
      where: { actorId: editor.id, targetId: id },
      select: { action: true },
      orderBy: { createdAt: 'asc' },
    })
    expect(actions.map(({ action }) => action)).toEqual([
      'category.create',
      'category.rename',
      'category.move',
    ])
    // Volta para o fim, e sai: Séries e Filmes ficam na ordem de sempre para os outros testes.
    await db.category.delete({ where: { id } })
  })
})
