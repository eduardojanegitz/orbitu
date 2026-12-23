import type { Prisma } from '@/generated/prisma/client'
import type { UniverseKind } from '@/generated/prisma/enums'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { MAX_ITEMS } from './sync'
import type { TmdbClient } from './tmdb'

type Tx = Prisma.TransactionClient

/**
 * O que o Editor vê e muda no catálogo (ADR 0038). Quem chama é o módulo `staff`, que confere o
 * papel e registra. Nada aqui é de uma pessoa: são dados públicos e nomes de categoria.
 */

const last = {
  orderBy: { startedAt: 'desc' },
  take: 1,
  select: { status: true, startedAt: true },
} as const

/**
 * Só o que é público: universos de órbita nunca chegam ao painel (ADR 0039). Um id deles responde como
 * inexistente em todas as funções daqui.
 */
const PUBLIC = { source: { not: 'ORBIT' } } as const

export async function listCatalog() {
  const rows = await getDb().universe.findMany({
    where: PUBLIC,
    select: {
      id: true,
      kind: true,
      title: true,
      originalTitle: true,
      publishedAt: true,
      syncedAt: true,
      category: { select: { name: true } },
      _count: { select: { items: true } },
      syncs: last,
    },
    orderBy: { createdAt: 'asc' },
  })
  return rows.map(({ title, originalTitle, category, _count, syncs, ...rest }) => ({
    ...rest,
    name: title ?? originalTitle,
    category: category?.name ?? null,
    items: _count.items,
    lastSync: syncs[0] ?? null,
  }))
}

export async function getCatalogUniverse(id: string) {
  const universe = await getDb()
    .universe.findUnique({
      where: { id, ...PUBLIC },
      select: {
        id: true,
        slug: true,
        kind: true,
        externalId: true,
        title: true,
        originalTitle: true,
        publishedAt: true,
        syncedAt: true,
        categoryId: true,
        _count: { select: { items: true } },
        syncs: {
          orderBy: { startedAt: 'desc' },
          take: 10,
          select: {
            id: true,
            status: true,
            created: true,
            updated: true,
            unchanged: true,
            errorKind: true,
            errorCode: true,
            startedAt: true,
          },
        },
      },
    })
    .catch(() => null) // id que não é uuid
  if (!universe) return null
  const { _count, title, originalTitle, ...rest } = universe
  return { ...rest, name: title ?? originalTitle, items: _count.items }
}

const year = (value?: string | null) => (value ? Number(value.slice(0, 4)) || null : null)
const SHOWN = 5

/**
 * Até cinco resultados, com nome, ano e quantos itens trariam, para o Editor conferir antes de
 * adicionar. Marca o que já está no catálogo e o que passa do limite de itens.
 */
export async function searchTmdb(kind: UniverseKind, query: string, client: TmdbClient) {
  const found =
    kind === 'TV_SERIES'
      ? await Promise.all(
          (await client.searchTv(query)).slice(0, SHOWN).map(async ({ id }) => {
            const series = await client.series(id)
            return {
              tmdbId: id,
              name: series.name,
              originalName: series.original_name,
              year: year(series.first_air_date),
              items: series.number_of_episodes ?? null,
            }
          }),
        )
      : await Promise.all(
          (await client.searchCollection(query)).slice(0, SHOWN).map(async ({ id }) => {
            const collection = await client.collection(id)
            const years = collection.parts.map((part) => year(part.release_date)).filter(Boolean)
            return {
              tmdbId: id,
              name: collection.name,
              originalName: collection.name,
              year: years.length ? Math.min(...(years as number[])) : null,
              items: collection.parts.length,
            }
          }),
        )
  const added = new Set(
    (
      await getDb().universe.findMany({
        where: { source: 'TMDB', externalId: { in: found.map(({ tmdbId }) => String(tmdbId)) } },
        select: { externalId: true },
      })
    ).map(({ externalId }) => externalId),
  )
  return found.map((result) => ({
    ...result,
    added: added.has(String(result.tmdbId)),
    tooBig: (result.items ?? 0) > MAX_ITEMS,
  }))
}

/** Publicar exige sincronização completa, itens e categoria. Ocultar não apaga voto nem match. */
export async function setPublished(tx: Tx, id: string, published: boolean) {
  const universe = await tx.universe.findUnique({
    where: { id, ...PUBLIC },
    select: {
      syncedAt: true,
      categoryId: true,
      publishedAt: true,
      _count: { select: { items: true } },
    },
  })
  if (!universe) throw new HttpError(404, 'NOT_FOUND')
  if (published === !!universe.publishedAt) throw new HttpError(409, 'NOTHING_TO_CHANGE')
  if (published && (!universe.syncedAt || !universe._count.items || !universe.categoryId))
    throw new HttpError(409, 'NOT_READY')
  await tx.universe.update({ where: { id }, data: { publishedAt: published ? new Date() : null } })
}

export async function setCategory(tx: Tx, id: string, categoryId: string | null) {
  if (categoryId && !(await tx.category.findUnique({ where: { id: categoryId } })))
    throw new HttpError(404, 'NOT_FOUND')
  const { count } = await tx.universe.updateMany({ where: { id, ...PUBLIC }, data: { categoryId } })
  if (!count) throw new HttpError(404, 'NOT_FOUND')
}

export const listCategories = () =>
  getDb().category.findMany({
    select: { id: true, name: true, _count: { select: { universes: true } } },
    orderBy: { position: 'asc' },
  })

const taken = (error: unknown) =>
  (error as { code?: string }).code === 'P2002' ? new HttpError(409, 'CATEGORY_EXISTS') : error

export async function createCategory(tx: Tx, name: string) {
  const { _max } = await tx.category.aggregate({ _max: { position: true } })
  return tx.category
    .create({ data: { name, position: (_max.position ?? -1) + 1 }, select: { id: true } })
    .catch((error) => {
      throw taken(error)
    })
}

export async function renameCategory(tx: Tx, id: string, name: string) {
  const { count } = await tx.category
    .updateMany({ where: { id }, data: { name } })
    .catch((error) => {
      throw taken(error)
    })
  if (!count) throw new HttpError(404, 'NOT_FOUND')
}

/** Troca de lugar com a vizinha. Na ponta, não há para onde ir. */
export async function moveCategory(tx: Tx, id: string, direction: 'up' | 'down') {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended('category-order', 0))`
  const all = await tx.category.findMany({
    orderBy: { position: 'asc' },
    select: { id: true, position: true },
  })
  const at = all.findIndex((category) => category.id === id)
  if (at < 0) throw new HttpError(404, 'NOT_FOUND')
  const other = all[direction === 'up' ? at - 1 : at + 1]
  if (!other) throw new HttpError(409, 'NOTHING_TO_CHANGE')
  await tx.category.update({ where: { id }, data: { position: other.position } })
  await tx.category.update({ where: { id: other.id }, data: { position: all[at]!.position } })
}
