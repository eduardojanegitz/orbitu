import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as catalogRoute } from '@/app/api/cron/catalog/route'
import { listPublished } from '@/modules/catalog/universes'
import {
  addUniverse,
  MAX_ITEMS,
  nextDue,
  syncStale,
  syncUniverse,
  RESYNC_AFTER_DAYS,
} from '@/modules/catalog/sync'
import { tmdbClient } from '@/modules/catalog/tmdb'
import { getDb } from '@/platform/db'
import { testEnv } from '../support/test-env'

const db = getDb()
const TOKEN = 'token-ficticio-dos-testes'
// Números que nenhum outro teste usa: este arquivo apaga e recria só estes universos.
const SERIES = 990001
const COLLECTION = 990002
const OURS = { externalId: { in: [String(SERIES), String(COLLECTION)] } }
const SERIES_ITEMS = { universe: { externalId: String(SERIES) } }
const DAY = 24 * 60 * 60 * 1000

/**
 * Série e coleção fictícias, no formato das respostas do TMDB: nenhum texto aqui é real.
 * A série tem temporada 0 de especiais, duas temporadas e um episódio sem tradução.
 * A coleção tem três filmes, um deles sem título traduzido.
 */
function fakeTmdb() {
  const episode = (season: number, number: number) => ({
    id: season * 100 + number,
    name: `Original ${season}x${number}`,
    overview: `Sinopse original ${season}x${number}`,
    season_number: season,
    episode_number: number,
    air_date: `1990-0${season}-1${number}`,
    runtime: 22,
    still_path: `/imagem-${season}-${number}.jpg`,
  })
  const part = (id: number, title: string, original: string) => ({
    id,
    title,
    original_title: original,
    original_language: 'en',
    overview: `Sinopse de ${title}`,
    release_date: `200${id % 10}-05-01`,
    backdrop_path: `/filme-${id}.jpg`,
  })
  const state = {
    seasons: {
      0: [episode(0, 1)],
      1: [episode(1, 1), episode(1, 2)],
      2: [episode(2, 1)],
    } as Record<number, ReturnType<typeof episode>[]>,
    untranslated: new Set(['2x1']),
    parts: [
      part(7003, 'O terceiro', 'The Third'),
      part(7001, 'O primeiro', 'The First'),
      part(7002, 'The Second', 'The Second'),
    ],
    episodes: 3,
    calls: [] as string[],
    tooMany: 0,
    status: 200,
  }
  const reply = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
    new Response(JSON.stringify(body), { status, headers })
  const fetcher = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const path = String(url).replace('https://api.themoviedb.org/3', '')
    state.calls.push(path)
    expect(new Headers(init?.headers).get('authorization')).toBe(`Bearer ${TOKEN}`)
    if (state.tooMany > 0) {
      state.tooMany--
      return reply({}, 429, { 'retry-after': '0' })
    }
    if (state.status !== 200) return reply({ status_message: 'falhou' }, state.status)
    if (path === `/tv/${SERIES}?language=pt-BR`)
      return reply({
        id: SERIES,
        name: 'Série de teste traduzida',
        original_name: 'Série de teste',
        original_language: 'en',
        first_air_date: '1990-01-10',
        number_of_episodes: state.episodes,
        seasons: Object.keys(state.seasons).map((n) => ({ season_number: Number(n) })),
      })
    if (path === `/collection/${COLLECTION}?language=pt-BR`)
      return reply({ id: COLLECTION, name: 'Coleção de teste', parts: state.parts })
    const film = path.match(/^\/movie\/(\d+)\?language=en$/)
    if (film) return reply({ id: Number(film[1]), overview: `Original ${film[1]}`, runtime: 100 })
    if (path.startsWith('/search/tv?query=s%C3%A9rie%20de%20teste&'))
      return reply({ results: [{ id: SERIES, name: 'Série de teste traduzida' }] })
    if (path.startsWith('/search/collection?'))
      return reply({ results: [{ id: COLLECTION, name: 'Coleção de teste' }] })
    const season = path.match(/^\/tv\/\d+\/season\/(\d+)\?language=en$/)
    if (season) return reply({ episodes: state.seasons[Number(season[1])] })
    const [, s, e] = path.match(/season\/(\d+)\/episode\/(\d+)\/translations$/)!
    const translations = state.untranslated.has(`${s}x${e}`)
      ? [{ iso_639_1: 'pt', iso_3166_1: 'BR', data: { name: '', overview: '' } }]
      : [
          { iso_639_1: 'pt', iso_3166_1: 'PT', data: { name: 'Europeu', overview: 'Europeu' } },
          {
            iso_639_1: 'pt',
            iso_3166_1: 'BR',
            data: { name: `Título ${s}x${e}`, overview: `Sinopse ${s}x${e}` },
          },
        ]
    return reply({ id: 1, translations })
  })
  return { state, client: tmdbClient(TOKEN, fetcher as typeof fetch) }
}

const items = (externalId: number) =>
  db.item.findMany({
    where: { universe: { externalId: String(externalId) } },
    orderBy: [{ season: 'asc' }, { episode: 'asc' }, { airDate: 'asc' }],
    include: { universe: true },
  })
const series = async () => (await addUniverse('TV_SERIES', SERIES, fakeTmdb().client)).id

beforeEach(async () => {
  await db.vote.deleteMany({ where: { item: { universe: OURS } } })
  await db.match.deleteMany({ where: { item: { universe: OURS } } })
  await db.item.deleteMany({ where: { universe: OURS } })
  await db.universe.deleteMany({ where: OURS })
})
afterAll(() => db.$disconnect())

describe('sincronização do catálogo', () => {
  it('uma série chega oculta, com todos os episódios das temporadas e sem os especiais', async () => {
    await series()
    const saved = await items(SERIES)
    expect(saved.map((i) => [i.season, i.episode])).toEqual([
      [1, 1],
      [1, 2],
      [2, 1],
    ])
    expect(saved[0]).toMatchObject({
      externalId: '101',
      title: 'Título 1x1',
      originalTitle: 'Original 1x1',
      overview: 'Sinopse 1x1',
      originalLanguage: 'en',
      runtimeMinutes: 22,
      imagePath: '/imagem-1-1.jpg',
      universe: {
        slug: `tv-${SERIES}`,
        kind: 'TV_SERIES',
        source: 'TMDB',
        externalId: String(SERIES),
        originalTitle: 'Série de teste',
        title: 'Série de teste traduzida',
        publishedAt: null,
      },
    })
    expect(saved[0]!.airDate!.toISOString()).toBe('1990-01-11T00:00:00.000Z')
    expect((await listPublished()).map(({ slug }) => slug)).not.toContain(`tv-${SERIES}`)
  })

  it('uma coleção traz os filmes em ordem de lançamento, sem temporada', async () => {
    const { id } = await addUniverse('MOVIE_COLLECTION', COLLECTION, fakeTmdb().client)
    const saved = await items(COLLECTION)
    expect(saved.map((i) => [i.title, i.season, i.episode])).toEqual([
      ['O primeiro', null, null],
      [null, null, null], // sem tradução, fica vazio e a tela mostra o original
      ['O terceiro', null, null],
    ])
    expect(saved[1]).toMatchObject({
      originalTitle: 'The Second',
      originalOverview: 'Original 7002',
      runtimeMinutes: 100,
      imagePath: '/filme-7002.jpg',
    })
    expect(await db.universe.findUnique({ where: { id } })).toMatchObject({
      kind: 'MOVIE_COLLECTION',
      slug: `collection-${COLLECTION}`,
      originalTitle: 'Coleção de teste',
    })
  })

  it('o mesmo universo não entra duas vezes', async () => {
    await series()
    await expect(addUniverse('TV_SERIES', SERIES, fakeTmdb().client)).rejects.toMatchObject({
      code: 'ALREADY_IN_CATALOG',
    })
  })

  it(`acima de ${MAX_ITEMS} itens, nada é gravado`, async () => {
    const { state, client } = fakeTmdb()
    state.episodes = MAX_ITEMS + 1
    const { id } = await addUniverse('TV_SERIES', SERIES, client)
    expect(await db.item.count({ where: SERIES_ITEMS })).toBe(0)
    expect(await db.catalogSync.findFirst({ where: { universeId: id } })).toMatchObject({
      status: 'FAILED',
      errorCode: 'UNIVERSE_TOO_BIG',
    })
  })

  it('sem tradução, guarda vazio em vez de inventar', async () => {
    await series()
    expect((await items(SERIES))[2]).toMatchObject({
      title: null,
      overview: null,
      originalTitle: 'Original 2x1',
    })
  })

  it('rodar de novo não cria nem altera nada; só o que mudou é atualizado', async () => {
    const id = await series()
    const { state, client } = fakeTmdb()
    const before = await items(SERIES)
    expect(await syncUniverse(id, client)).toMatchObject({ created: 0, updated: 0, unchanged: 3 })
    expect((await items(SERIES)).map((i) => i.updatedAt)).toEqual(before.map((i) => i.updatedAt))

    state.seasons[1]![1]!.overview = 'Sinopse original corrigida'
    state.seasons[2]!.push({ ...state.seasons[2]![0]!, id: 202, episode_number: 2 })
    expect(await syncUniverse(id, client)).toMatchObject({ created: 1, updated: 1, unchanged: 2 })
    expect(await db.item.count({ where: SERIES_ITEMS })).toBe(4)
  })

  it('duas sincronizações ao mesmo tempo não duplicam', async () => {
    const id = await series()
    await db.item.deleteMany({ where: SERIES_ITEMS })
    const { client } = fakeTmdb()
    await Promise.all([syncUniverse(id, client), syncUniverse(id, client)])
    expect(await db.item.count({ where: SERIES_ITEMS })).toBe(3)
  })

  it('espera quando o TMDB pede calma', async () => {
    const { state, client } = fakeTmdb()
    state.tooMany = 2
    await addUniverse('TV_SERIES', SERIES, client)
    expect(await db.item.count({ where: SERIES_ITEMS })).toBe(3)
  })

  it('falha registrada, catálogo anterior intacto e sem o token no log', async () => {
    const id = await series()
    const { state, client } = fakeTmdb()
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    state.status = 401
    await expect(syncUniverse(id, client)).rejects.toMatchObject({ code: 401 })
    expect(await db.item.count({ where: SERIES_ITEMS })).toBe(3)
    const run = await db.catalogSync.findFirst({
      where: { universeId: id },
      orderBy: { startedAt: 'desc' },
    })
    expect(run).toMatchObject({ status: 'FAILED', errorKind: 'TmdbError', errorCode: '401' })
    expect(JSON.stringify(log.mock.calls)).not.toContain(TOKEN)
    log.mockRestore()
  })

  it('o próximo a renovar é o nunca sincronizado, depois o mais antigo além do prazo', async () => {
    const scope = OURS
    const tv = await series()
    const { client } = fakeTmdb()
    const films = (await addUniverse('MOVIE_COLLECTION', COLLECTION, client)).id
    expect(await nextDue(Date.now(), scope)).toBeNull()
    const later = Date.now() + (RESYNC_AFTER_DAYS + 1) * DAY
    const ago = (days: number) => ({ syncedAt: new Date(Date.now() - days * DAY) })
    await db.universe.update({ where: { id: films }, data: ago(1) })
    expect((await nextDue(later, scope))?.id).toBe(films)
    await db.universe.update({ where: { id: tv }, data: ago(2) })
    expect((await nextDue(later, scope))?.id).toBe(tv)
    await db.universe.update({ where: { id: films }, data: { syncedAt: null } })
    expect((await nextDue(Date.now(), scope))?.id).toBe(films)
  })

  it('o cron renova no máximo um universo por vez', async () => {
    expect(await syncStale(undefined)).toEqual({ skipped: 'NO_TOKEN' })
    const { client } = fakeTmdb()
    const result = await syncStale(client, Date.now() + 365 * DAY)
    expect(Object.keys(result).length).toBeLessThanOrEqual(1)
  })

  it('a rota manual exige o segredo do cron e o token', async () => {
    const secret = 'segredo-do-cron-usado-so-nos-testes'
    process.env.CRON_SECRET = secret
    const call = (authorization: string) =>
      catalogRoute(
        new Request(`${testEnv.APP_URL}/api/cron/catalog`, {
          method: 'POST',
          headers: { authorization },
        }),
      )
    expect((await call('Bearer errado')).status).toBe(401)
    expect(await (await call(`Bearer ${secret}`)).json()).toEqual({ code: 'TMDB_NOT_CONFIGURED' })
  })
})
