import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { currentUniverse } from '@/modules/catalog/choice'
import { addUniverse, syncUniverse } from '@/modules/catalog/sync'
import { tmdbClient } from '@/modules/catalog/tmdb'
import { getDeck } from '@/modules/discovery/deck'
import { getOwnVotes } from '@/modules/discovery/own-votes'
import { getProgress } from '@/modules/discovery/progress'
import { castVote } from '@/modules/discovery/votes'
import { requireOrbitAccess, type OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'
import { linked, people, type Member } from '../support/member'

const db = getDb()
// Só este arquivo cria listas prontas no banco de integração.
const OURS = { slug: { in: ['filmes', 'series'] } }

/** Respostas inventadas, no formato do TMDB. Cada página traz só os ids pedidos. */
function fakeTmdb(world: number[], brazil: number[] = []) {
  const state = { world, brazil, gone: new Set<number>(), calls: [] as string[] }
  const details = (id: number) => ({
    id,
    title: id === 3 ? 'Shrak' : `Filme ${id}`,
    original_title: id === 3 ? 'Shrak' : `Movie ${id}`,
    name: `Série ${id}`,
    original_name: `Show ${id}`,
    original_language: 'en',
    overview: id === 2 ? '' : `Sinopse ${id}`,
    release_date: '2001-05-01',
    first_air_date: '2002-05-01',
    runtime: id === 2 ? 0 : 90,
    backdrop_path: `/f-${id}.jpg`,
    genres: id % 2 ? [{ id: 35 }, { id: 18 }] : [{ id: 10765 }, { id: 999999 }],
  })
  const fetcher = async (url: string | URL | Request) => {
    const path = String(url).replace('https://api.themoviedb.org/3', '')
    state.calls.push(path)
    if (path.startsWith('/discover/')) {
      const query = new URLSearchParams(path.split('?')[1])
      const ids = query.has('with_origin_country') ? state.brazil : state.world
      return Response.json({ results: query.get('page') === '1' ? ids.map((id) => ({ id })) : [] })
    }
    const [, id, language] = path.match(/^\/(?:movie|tv)\/(\d+)\?language=(.+)$/)!
    if (state.gone.has(Number(id))) return Response.json({}, { status: 404 })
    if (language === 'en') return Response.json({ overview: `Overview ${id}` })
    return Response.json(details(Number(id)))
  }
  return { state, client: tmdbClient('ficticio', fetcher as typeof fetch) }
}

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

const titles = async (universeId: string) =>
  db.item.findMany({ where: { universeId }, orderBy: { externalId: 'asc' } })

describe('listas prontas', () => {
  it('filmes: junta mundo e Brasil sem repetir, com gêneros nossos e textos honestos', async () => {
    const { state, client } = fakeTmdb([1, 2, 3], [3, 4])
    const { id } = await addUniverse('MOVIE_PICKS', undefined, client)
    const universe = await db.universe.findUniqueOrThrow({ where: { id } })
    expect(universe).toMatchObject({ slug: 'filmes', title: 'Filmes', publishedAt: null })
    expect(universe.syncedAt).not.toBeNull()
    const [one, two, three, four, ...rest] = await titles(id)
    expect(rest).toEqual([])
    expect(one).toMatchObject({
      title: 'Filme 1',
      tags: ['comedy', 'drama'],
      runtimeMinutes: 90,
      season: null,
      originalOverview: null,
    })
    // Sem sinopse em português: a original, e a duração 0 do TMDB vira desconhecida.
    expect(two).toMatchObject({
      overview: null,
      originalOverview: 'Overview 2',
      runtimeMinutes: null,
      tags: ['fantasy', 'scifi'],
    })
    // O mesmo nome nos dois idiomas não é falta de tradução.
    expect(three!.title).toBe('Shrak')
    expect(four!.title).toBe('Filme 4')
    expect(state.calls.filter((path) => path.startsWith('/movie/2?'))).toHaveLength(2)
    expect(state.calls.every((path) => !path.startsWith('/tv/'))).toBe(true)
  })

  it('séries inteiras vêm pelo outro endereço, sem noticiário nem entrevista', async () => {
    const { state, client } = fakeTmdb([5])
    const { id } = await addUniverse('SERIES_PICKS', undefined, client)
    expect(await titles(id)).toMatchObject([{ title: 'Série 5', season: null, episode: null }])
    expect(
      state.calls
        .filter((path) => path.startsWith('/discover/'))
        .every((path) => path.includes('/tv?') && path.includes('without_genres=10763,10767')),
    ).toBe(true)
  })

  it('só existe uma de cada', async () => {
    const { client } = fakeTmdb([1])
    await addUniverse('MOVIE_PICKS', undefined, client)
    await expect(addUniverse('MOVIE_PICKS', undefined, client)).rejects.toMatchObject({
      code: 'ALREADY_IN_CATALOG',
    })
  })

  it('renovar: quem saiu dos conhecidos fica e é atualizado; retirado do TMDB não trava', async () => {
    const { state, client } = fakeTmdb([1, 2, 3])
    const { id } = await addUniverse('MOVIE_PICKS', undefined, client)
    expect(await syncUniverse(id, client)).toMatchObject({ created: 0, updated: 0, unchanged: 3 })
    state.world = [3, 6]
    state.gone.add(2)
    state.calls = []
    expect(await syncUniverse(id, client)).toMatchObject({ created: 1, updated: 0, unchanged: 2 })
    expect(state.calls).toContain('/movie/1?language=pt-BR')
    expect((await titles(id)).map(({ externalId }) => externalId)).toEqual(['1', '2', '3', '6'])
  })
})

describe('gênero e progresso', () => {
  let lia: Member, teo: Member, orbit: string, asLia: OrbitAccess, asTeo: OrbitAccess
  beforeAll(async () => {
    ;[lia, teo] = (await people(2)) as [Member, Member]
    orbit = await linked(lia, teo)
    asLia = await requireOrbitAccess(lia.id, orbit)
    asTeo = await requireOrbitAccess(teo.id, orbit)
  }, 30_000)

  const publish = async () => {
    // Ímpares são comédia e drama; pares, ficção e fantasia. Com 9, só os ímpares chegam a 5.
    const { client } = fakeTmdb([1, 2, 3, 4, 5, 6, 7, 8, 9])
    const { id } = await addUniverse('MOVIE_PICKS', undefined, client)
    await db.universe.update({ where: { id }, data: { publishedAt: new Date() } })
    return id
  }

  it('sem escolha, a pessoa está indecisa; depois de escolher, vêm os gêneros com 5 ou mais', async () => {
    const id = await publish()
    // Um segundo universo publicado, para haver o que escolher.
    const { id: other } = await addUniverse('SERIES_PICKS', undefined, fakeTmdb([1]).client)
    await db.universe.update({ where: { id: other }, data: { publishedAt: new Date() } })
    expect((await currentUniverse({ ...asLia }))!.undecided).toBe(true)
    expect((await lia.orbit(orbit, 'universe', { body: { universeId: id } })).status).toBe(200)
    const chosen = (await currentUniverse({ ...asLia }))!
    expect(chosen).toMatchObject({ id, undecided: false, seasons: [], cover: 'popcorn' })
    expect(chosen.tags.toSorted()).toEqual(['comedy', 'drama'])
    // A escolha dela não decide pela outra pessoa.
    expect((await currentUniverse({ ...asTeo }))!.undecided).toBe(true)
  })

  it('o gênero filtra o baralho e os votos, e a rota recusa um que não existe', async () => {
    const id = await publish()
    const deck = await getDeck(asLia, id, { tag: 'comedy' })
    expect(deck).toMatchObject({ total: 5, voted: 0 })
    expect(deck.cards.every(({ form }) => form === 'movie')).toBe(true)
    await castVote(asLia, { itemId: deck.cards[0]!.id, value: 'LIKE', endMatch: false })
    expect(await getOwnVotes(asLia, id, { tag: 'comedy' })).toHaveLength(1)
    expect(await getOwnVotes(asLia, id, { tag: 'fantasy' })).toHaveLength(0)
    const read = async (query: string) => {
      const { GET } = await import('@/app/api/orbits/[id]/deck/route')
      return lia.send(
        (request) => GET(request, { params: Promise.resolve({ id: orbit }) }),
        `/api/orbits/${orbit}/deck?${query}`,
        { method: 'GET' },
      )
    }
    await lia.orbit(orbit, 'universe', { body: { universeId: id } })
    expect((await read('tag=comedy')).data).toMatchObject({ total: 5, voted: 1 })
    expect((await read("tag=' OR true --")).status).toBe(400)
  })

  it('o progresso conta só os votos de quem olha', async () => {
    const id = await publish()
    const { cards } = await getDeck(asTeo, id)
    const before = await getProgress(asLia, [id])
    for (const { id: itemId } of cards.slice(0, 3))
      await castVote(asTeo, { itemId, value: 'LIKE', endMatch: false })
    expect(await getProgress(asLia, [id])).toEqual(before)
    expect((await getProgress(asTeo, [id])).get(id)).toEqual({ total: 9, voted: 3 })
  })
})
