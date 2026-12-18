import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as catalogRoute } from '@/app/api/cron/catalog/route'
import { syncStale, syncUniverse, UNIVERSES } from '@/modules/catalog/sync'
import { tmdbClient } from '@/modules/catalog/tmdb'
import { getDb } from '@/platform/db'
import { testEnv } from '../support/test-env'

const db = getDb()
const TOKEN = 'token-ficticio-dos-testes'
const ID = UNIVERSES.friends.tmdbId
const FRIENDS = { universe: { slug: 'friends' } }

/**
 * Série fictícia, no formato das respostas do TMDB: nenhum texto aqui é de Friends.
 * Temporada 0 de especiais, duas temporadas, e um episódio sem tradução.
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
  const state = {
    seasons: {
      0: [episode(0, 1)],
      1: [episode(1, 1), episode(1, 2)],
      2: [episode(2, 1)],
    } as Record<number, ReturnType<typeof episode>[]>,
    untranslated: new Set(['2x1']),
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
    if (path === `/tv/${ID}`)
      return reply({
        id: ID,
        original_name: 'Série de teste',
        original_language: 'en',
        seasons: Object.keys(state.seasons).map((n) => ({ season_number: Number(n) })),
      })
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

const items = () =>
  db.item.findMany({
    where: FRIENDS,
    orderBy: [{ season: 'asc' }, { episode: 'asc' }],
    include: { universe: true },
  })

beforeEach(async () => {
  // Só o universo deste arquivo: outros testes criam os seus no mesmo banco.
  await db.vote.deleteMany({ where: { item: FRIENDS } })
  await db.match.deleteMany({ where: { item: FRIENDS } })
  await db.item.deleteMany({ where: FRIENDS })
  await db.universe.deleteMany({ where: { slug: 'friends' } })
})
afterAll(() => db.$disconnect())

describe('sincronização do catálogo', () => {
  it('traz todos os episódios das temporadas, sem os especiais', async () => {
    const { client } = fakeTmdb()
    expect(await syncUniverse('friends', client)).toMatchObject({ created: 3, updated: 0 })
    const saved = await items()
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
        slug: 'friends',
        source: 'TMDB',
        externalId: String(ID),
        originalTitle: 'Série de teste',
      },
    })
    expect(saved[0]!.airDate!.toISOString()).toBe('1990-01-11T00:00:00.000Z')
  })

  it('sem tradução, guarda vazio em vez de inventar', async () => {
    await syncUniverse('friends', fakeTmdb().client)
    expect((await items())[2]).toMatchObject({
      title: null,
      overview: null,
      originalTitle: 'Original 2x1',
    })
  })

  it('rodar de novo não cria nem altera nada; só o que mudou é atualizado', async () => {
    const { state, client } = fakeTmdb()
    await syncUniverse('friends', client)
    const before = await items()
    expect(await syncUniverse('friends', client)).toMatchObject({
      created: 0,
      updated: 0,
      unchanged: 3,
    })
    expect((await items()).map((i) => i.updatedAt)).toEqual(before.map((i) => i.updatedAt))

    state.seasons[1]![1]!.overview = 'Sinopse original corrigida'
    state.seasons[2]!.push({ ...state.seasons[2]![0]!, id: 202, episode_number: 2 })
    expect(await syncUniverse('friends', client)).toMatchObject({
      created: 1,
      updated: 1,
      unchanged: 2,
    })
    expect(await db.item.count({ where: FRIENDS })).toBe(4)
    expect(await db.universe.count({ where: { slug: 'friends' } })).toBe(1)
  })

  it('duas sincronizações ao mesmo tempo não duplicam', async () => {
    const { client } = fakeTmdb()
    await Promise.all([syncUniverse('friends', client), syncUniverse('friends', client)])
    expect(await db.item.count({ where: FRIENDS })).toBe(3)
  })

  it('espera quando o TMDB pede calma', async () => {
    const { state, client } = fakeTmdb()
    state.tooMany = 2
    expect(await syncUniverse('friends', client)).toMatchObject({ created: 3 })
  })

  it('falha registrada, catálogo anterior intacto e sem o token no log', async () => {
    const { state, client } = fakeTmdb()
    await syncUniverse('friends', client)
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    state.status = 401
    await expect(syncUniverse('friends', client)).rejects.toMatchObject({ code: 401 })
    expect(await db.item.count({ where: FRIENDS })).toBe(3)
    const run = await db.catalogSync.findFirst({
      where: { slug: 'friends' },
      orderBy: { startedAt: 'desc' },
    })
    expect(run).toMatchObject({ status: 'FAILED', errorKind: 'TmdbError', errorCode: '401' })
    expect(JSON.stringify(log.mock.calls)).not.toContain(TOKEN)
    log.mockRestore()
  })

  it('o cron só sincroniza o que passou do prazo', async () => {
    const { state, client } = fakeTmdb()
    expect(await syncStale(undefined)).toEqual({ skipped: 'NO_TOKEN' })
    expect(await syncStale(client)).toMatchObject({ friends: { created: 3 } })
    state.calls.length = 0
    expect(await syncStale(client)).toEqual({})
    expect(state.calls).toEqual([])
    expect(await syncStale(client, Date.now() + 31 * 24 * 60 * 60 * 1000)).toMatchObject({
      friends: { unchanged: 3 },
    })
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
