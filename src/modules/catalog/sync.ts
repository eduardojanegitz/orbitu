import { getDb } from '@/platform/db'
import { readEnv } from '@/platform/env'
import { logError } from '@/platform/log'
import { tmdbClient, type Episode, type TmdbClient, type Translation } from './tmdb'

/** Universos que o Orbitu oferece. O id é o da série no TMDB. */
export const UNIVERSES = { friends: { tmdbId: 1668 } } as const
export type UniverseSlug = keyof typeof UNIVERSES

const DAY = 24 * 60 * 60 * 1000
/** O TMDB aceita cache de até 6 meses; renovamos bem antes. */
export const RESYNC_AFTER_DAYS = 30
// Poucas chamadas ao mesmo tempo, bem abaixo do limite do TMDB.
const PARALLEL = 4

async function inBatches<T, R>(list: T[], run: (item: T) => Promise<R>) {
  const results: R[] = []
  for (let i = 0; i < list.length; i += PARALLEL)
    results.push(...(await Promise.all(list.slice(i, i + PARALLEL).map(run))))
  return results
}

const toRow = (episode: Episode, translation: Translation, originalLanguage: string) => ({
  externalId: String(episode.id),
  title: translation.title ?? null,
  originalTitle: episode.name,
  overview: translation.overview ?? null,
  originalOverview: episode.overview.trim() || null,
  originalLanguage,
  season: episode.season_number,
  episode: episode.episode_number,
  airDate: episode.air_date ? new Date(`${episode.air_date}T00:00:00Z`) : null,
  runtimeMinutes: episode.runtime ?? null,
  imagePath: episode.still_path ?? null,
})
type Row = ReturnType<typeof toRow>

const same = (row: Row, saved: Row) =>
  (Object.keys(row) as (keyof Row)[]).every((key) =>
    row[key] instanceof Date
      ? (row[key] as Date).getTime() === (saved[key] as Date | null)?.getTime()
      : row[key] === saved[key],
  )

/**
 * Busca tudo primeiro e só então grava, numa transação sem chamada externa. Rodar de novo não
 * cria nem altera o que não mudou. Episódios que sumirem do TMDB ficam: votos podem apontar para eles.
 */
export async function syncUniverse(slug: UniverseSlug, client: TmdbClient) {
  const db = getDb()
  const run = await db.catalogSync.create({ data: { slug }, select: { id: true } })
  try {
    const { tmdbId } = UNIVERSES[slug]
    const series = await client.series(tmdbId)
    // A temporada 0 reúne especiais, que não fazem parte da série.
    const seasons = series.seasons.map((s) => s.season_number).filter((n) => n > 0)
    const episodes = (
      await inBatches(seasons, (n) => client.season(tmdbId, n, series.original_language))
    ).flat()
    const translations = await inBatches(episodes, (e) =>
      client.translation(tmdbId, e.season_number, e.episode_number),
    )
    const rows = episodes.map((e, i) => toRow(e, translations[i]!, series.original_language))

    const counts = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`catalog:${slug}`}, 0))`
      const universe = await tx.universe.upsert({
        where: { slug },
        create: {
          slug,
          kind: 'TV_SERIES',
          source: 'TMDB',
          externalId: String(series.id),
          originalTitle: series.original_name,
        },
        update: {},
        select: { id: true, originalTitle: true },
      })
      if (universe.originalTitle !== series.original_name)
        await tx.universe.update({
          where: { id: universe.id },
          data: { originalTitle: series.original_name },
        })
      const saved = new Map(
        (
          await tx.item.findMany({
            where: { universeId: universe.id },
            select: {
              id: true,
              externalId: true,
              title: true,
              originalTitle: true,
              overview: true,
              originalOverview: true,
              originalLanguage: true,
              season: true,
              episode: true,
              airDate: true,
              runtimeMinutes: true,
              imagePath: true,
            },
          })
        ).map(({ id, ...row }) => [row.externalId, { id, row: row as Row }]),
      )
      const created = rows.filter((row) => !saved.has(row.externalId))
      const changed = rows.filter((row) => {
        const old = saved.get(row.externalId)
        return old && !same(row, old.row)
      })
      await tx.item.createMany({
        data: created.map((row) => ({ ...row, universeId: universe.id })),
      })
      for (const row of changed)
        await tx.item.update({ where: { id: saved.get(row.externalId)!.id }, data: row })
      await tx.universe.update({ where: { id: universe.id }, data: { syncedAt: new Date() } })
      return {
        universeId: universe.id,
        created: created.length,
        updated: changed.length,
        unchanged: rows.length - created.length - changed.length,
      }
    })
    await db.catalogSync.update({
      where: { id: run.id },
      data: { ...counts, status: 'SUCCEEDED', finishedAt: new Date() },
    })
    return counts
  } catch (error) {
    logError(`sincronização do catálogo falhou: ${slug}`, error)
    await db.catalogSync.update({
      where: { id: run.id },
      data: {
        status: 'FAILED',
        finishedAt: new Date(),
        errorKind: error instanceof Error ? error.name.slice(0, 40) : 'unknown',
        errorCode: String((error as { code?: unknown }).code ?? '').slice(0, 40) || null,
      },
    })
    throw error
  }
}

/** Cliente com o token do ambiente. Sem token, não há sincronização. */
export function envClient() {
  const token = readEnv().TMDB_API_TOKEN
  return token ? tmdbClient(token) : undefined
}

/** Para o cron diário: só sincroniza o que nunca foi sincronizado ou passou do prazo. */
export async function syncStale(client = envClient(), now = Date.now()) {
  if (!client) return { skipped: 'NO_TOKEN' as const }
  const synced = await getDb().universe.findMany({ select: { slug: true, syncedAt: true } })
  const fresh = new Set(
    synced
      .filter(({ syncedAt }) => syncedAt && now - syncedAt.getTime() < RESYNC_AFTER_DAYS * DAY)
      .map(({ slug }) => slug),
  )
  const due = (Object.keys(UNIVERSES) as UniverseSlug[]).filter((slug) => !fresh.has(slug))
  const results: Record<string, unknown> = {}
  for (const slug of due) {
    try {
      const { created, updated, unchanged } = await syncUniverse(slug, client)
      results[slug] = { created, updated, unchanged }
    } catch {
      // A falha fica registrada; o app segue com o catálogo que já tinha.
      results[slug] = 'FAILED'
    }
  }
  return results
}
