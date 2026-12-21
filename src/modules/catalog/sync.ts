import type { Prisma } from '@/generated/prisma/client'
import type { UniverseKind } from '@/generated/prisma/enums'
import { getDb } from '@/platform/db'
import { readEnv } from '@/platform/env'
import { HttpError } from '@/platform/http'
import { logError } from '@/platform/log'
import { tmdbClient, type Episode, type Part, type TmdbClient, type Translation } from './tmdb'

const DAY = 24 * 60 * 60 * 1000
/** O TMDB aceita cache de até 6 meses; renovamos bem antes. */
export const RESYNC_AFTER_DAYS = 30
/** Para a sincronização caber no tempo máximo de uma requisição na Vercel gratuita (ADR 0038). */
export const MAX_ITEMS = 500
// Poucas chamadas ao mesmo tempo, bem abaixo do limite do TMDB.
const PARALLEL = 4

async function inBatches<T, R>(list: T[], run: (item: T) => Promise<R>) {
  const results: R[] = []
  for (let i = 0; i < list.length; i += PARALLEL)
    results.push(...(await Promise.all(list.slice(i, i + PARALLEL).map(run))))
  return results
}

const date = (value?: string | null) => (value ? new Date(`${value}T00:00:00Z`) : null)

const episodeRow = (episode: Episode, translation: Translation, originalLanguage: string) => ({
  externalId: String(episode.id),
  title: translation.title ?? null,
  originalTitle: episode.name,
  overview: translation.overview ?? null,
  originalOverview: episode.overview.trim() || null,
  originalLanguage,
  season: episode.season_number,
  episode: episode.episode_number,
  airDate: date(episode.air_date),
  runtimeMinutes: episode.runtime ?? null,
  imagePath: episode.still_path ?? null,
})
type Row = Omit<ReturnType<typeof episodeRow>, 'season' | 'episode'> & {
  season: number | null
  episode: number | null
}

/**
 * Em português, o TMDB devolve o título original quando falta tradução. Nesse caso fica vazio,
 * e a tela avisa o idioma, como nos episódios.
 */
const movieRow = (
  part: Part,
  original: { overview?: string | null; runtime?: number | null },
): Row => {
  const translated = part.original_language === 'pt' || part.title !== part.original_title
  return {
    externalId: String(part.id),
    title: translated ? part.title : null,
    originalTitle: part.original_title,
    overview: part.overview?.trim() || null,
    originalOverview: original.overview?.trim() || null,
    originalLanguage: part.original_language,
    season: null,
    episode: null,
    airDate: date(part.release_date),
    runtimeMinutes: original.runtime ?? null,
    imagePath: part.backdrop_path ?? null,
  }
}

const same = (row: Row, saved: Row) =>
  (Object.keys(row) as (keyof Row)[]).every((key) =>
    row[key] instanceof Date
      ? (row[key] as Date).getTime() === (saved[key] as Date | null)?.getTime()
      : row[key] === saved[key],
  )

const tooBig = () => new HttpError(422, 'UNIVERSE_TOO_BIG')

/** Tudo de uma série, com a temporada 0 de especiais de fora: ela não faz parte da série. */
async function fetchSeries(client: TmdbClient, tmdbId: number) {
  const series = await client.series(tmdbId)
  if ((series.number_of_episodes ?? 0) > MAX_ITEMS) throw tooBig()
  const seasons = series.seasons.map((s) => s.season_number).filter((n) => n > 0)
  const episodes = (
    await inBatches(seasons, (n) => client.season(tmdbId, n, series.original_language))
  ).flat()
  if (episodes.length > MAX_ITEMS) throw tooBig()
  const translations = await inBatches(episodes, (e) =>
    client.translation(tmdbId, e.season_number, e.episode_number),
  )
  return {
    originalTitle: series.original_name,
    title: series.name !== series.original_name ? series.name : null,
    rows: episodes.map((e, i) => episodeRow(e, translations[i]!, series.original_language)),
  }
}

async function fetchCollection(client: TmdbClient, tmdbId: number) {
  const found = await client.collection(tmdbId)
  if (found.parts.length > MAX_ITEMS) throw tooBig()
  const originals = await inBatches(found.parts, (part) =>
    client.movie(part.id, part.original_language),
  )
  return {
    originalTitle: found.name,
    title: null,
    rows: found.parts.map((part, i) => movieRow(part, originals[i]!)),
  }
}

const fetchUniverse = (kind: UniverseKind, client: TmdbClient, tmdbId: number) =>
  kind === 'TV_SERIES' ? fetchSeries(client, tmdbId) : fetchCollection(client, tmdbId)

/**
 * Busca tudo primeiro e só então grava, numa transação sem chamada externa. Rodar de novo não
 * cria nem altera o que não mudou. Itens que sumirem do TMDB ficam: votos podem apontar para eles.
 */
export async function syncUniverse(universeId: string, client: TmdbClient) {
  const db = getDb()
  const universe = await db.universe.findUniqueOrThrow({
    where: { id: universeId, source: 'TMDB' },
    select: { slug: true, kind: true, externalId: true },
  })
  const { slug } = universe
  const run = await db.catalogSync.create({ data: { slug, universeId }, select: { id: true } })
  try {
    const found = await fetchUniverse(universe.kind, client, Number(universe.externalId))
    const counts = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`catalog:${slug}`}, 0))`
      await tx.universe.update({
        where: { id: universeId },
        data: { originalTitle: found.originalTitle, title: found.title },
      })
      const saved = new Map(
        (
          await tx.item.findMany({
            where: { universeId },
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
      const created = found.rows.filter((row) => !saved.has(row.externalId))
      const changed = found.rows.filter((row) => {
        const old = saved.get(row.externalId)
        return old && !same(row, old.row)
      })
      await tx.item.createMany({ data: created.map((row) => ({ ...row, universeId })) })
      for (const row of changed)
        await tx.item.update({ where: { id: saved.get(row.externalId)!.id }, data: row })
      await tx.universe.update({ where: { id: universeId }, data: { syncedAt: new Date() } })
      return {
        universeId,
        created: created.length,
        updated: changed.length,
        unchanged: found.rows.length - created.length - changed.length,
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

export const slugOf = (kind: UniverseKind, tmdbId: number) =>
  `${kind === 'TV_SERIES' ? 'tv' : 'collection'}-${tmdbId}`

/**
 * Cria o universo oculto e já sincroniza. Ele só aparece para as pessoas quando o Editor publica.
 * Se a sincronização falhar, o universo fica, com a falha registrada, para tentar de novo.
 */
export async function addUniverse(kind: UniverseKind, tmdbId: number, client: TmdbClient) {
  const db = getDb()
  const existing = await db.universe.findUnique({
    where: { source_externalId: { source: 'TMDB', externalId: String(tmdbId) } },
    select: { id: true },
  })
  // Série e coleção têm listas de ids separadas no TMDB, e a chave única é só o id: um número
  // repetido entre as duas fica recusado. É raro, e recusar não estraga nada.
  if (existing) throw new HttpError(409, 'ALREADY_IN_CATALOG')
  const universe = await db.universe.create({
    data: {
      slug: slugOf(kind, tmdbId),
      kind,
      source: 'TMDB',
      externalId: String(tmdbId),
      originalTitle: slugOf(kind, tmdbId),
    },
    select: { id: true },
  })
  await syncUniverse(universe.id, client).catch(() => undefined)
  return universe
}

/** Cliente com o token do ambiente. Sem token, não há sincronização. */
export function envClient() {
  const token = readEnv().TMDB_API_TOKEN
  return token ? tmdbClient(token) : undefined
}

/**
 * O próximo universo a renovar: um nunca sincronizado ou o mais antigo depois de 30 dias.
 * `scope` existe para os testes, que dividem o banco com outros arquivos.
 */
export const nextDue = (now = Date.now(), scope: Prisma.UniverseWhereInput = {}) =>
  getDb().universe.findFirst({
    where: {
      ...scope,
      source: 'TMDB',
      OR: [{ syncedAt: null }, { syncedAt: { lt: new Date(now - RESYNC_AFTER_DAYS * DAY) } }],
    },
    orderBy: [{ syncedAt: { sort: 'asc', nulls: 'first' } }, { createdAt: 'asc' }],
    select: { id: true, slug: true },
  })

/**
 * Para o cron diário: no máximo um universo por dia, para caber no tempo máximo da Vercel
 * gratuita. Com 30 dias de prazo, cabem 30 universos.
 */
export async function syncStale(client = envClient(), now = Date.now()) {
  if (!client) return { skipped: 'NO_TOKEN' as const }
  const due = await nextDue(now)
  if (!due) return {}
  try {
    const { created, updated, unchanged } = await syncUniverse(due.id, client)
    return { [due.slug]: { created, updated, unchanged } }
  } catch {
    // A falha fica registrada; o app segue com o catálogo que já tinha.
    return { [due.slug]: 'FAILED' }
  }
}
