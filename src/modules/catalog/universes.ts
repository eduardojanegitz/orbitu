import type { UniverseKind } from '@/generated/prisma/enums'
import { getDb } from '@/platform/db'
import { coverOf, coverPath, type CoverName } from '@/ui/cover-names'
import { isTag } from './tags'

export type UniverseChoice = {
  id: string
  slug: string
  name: string
  kind: UniverseKind
  category: string | null
  cover: CoverName
  /** Criado pela própria órbita: aparece só para ela, no grupo "Da órbita". */
  own?: boolean
}

const COVER_OF: Record<UniverseKind, CoverName> = {
  TV_SERIES: 'tv',
  SERIES_PICKS: 'tv',
  MOVIE_COLLECTION: 'popcorn',
  MOVIE_PICKS: 'popcorn',
  TRIPS: 'suitcase',
  FOODS: 'plate',
  OUTINGS: 'ticket',
  GAMES: 'dice',
  LIST: 'star',
}

/**
 * O que as pessoas podem escolher: publicados, já sincronizados e com itens, agrupados pela
 * ordem das categorias. Universo oculto some daqui, mas votos e matches dele continuam.
 */
export async function listPublished(): Promise<UniverseChoice[]> {
  const rows = await getDb().universe.findMany({
    where: {
      source: { not: 'ORBIT' },
      publishedAt: { not: null },
      syncedAt: { not: null },
      items: { some: {} },
    },
    select: {
      id: true,
      slug: true,
      kind: true,
      title: true,
      originalTitle: true,
      category: { select: { name: true, position: true } },
    },
  })
  return rows
    .map(({ title, originalTitle, category, ...rest }) => ({
      ...rest,
      name: title ?? originalTitle,
      category: category?.name ?? null,
      position: category?.position ?? Number.MAX_SAFE_INTEGER,
    }))
    .toSorted((a, b) => a.position - b.position || a.name.localeCompare(b.name, 'pt-BR'))
    .map(({ id, slug, kind, name, category }) => ({
      id,
      slug,
      kind,
      name,
      category,
      cover: COVER_OF[kind],
    }))
}

/** Os da órbita com pelo menos um item, na ordem de criação. Nenhuma outra órbita os vê. */
async function listOwn(orbitId: string): Promise<UniverseChoice[]> {
  const rows = await getDb().universe.findMany({
    where: { orbitId, source: 'ORBIT', removedAt: null, items: { some: { removedAt: null } } },
    select: { id: true, slug: true, kind: true, title: true, cover: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
  return rows.map(({ title, cover, ...rest }) => ({
    ...rest,
    cover: coverOf(coverPath(cover as CoverName)) ?? COVER_OF.LIST,
    name: title ?? '',
    category: null,
    own: true,
  }))
}

/** O que a pessoa pode escolher nesta órbita: os publicados e, por último, os da própria órbita. */
export async function listChoices(orbitId: string) {
  const [published, own] = await Promise.all([listPublished(), listOwn(orbitId)])
  return [...published, ...own]
}

/** Com menos itens, o filtro acabaria em um ou dois votos. */
const TAG_MIN = 5

/** Os temas presentes num universo, para filtrar. */
export async function tagsOf(universeId: string) {
  const rows = await getDb().$queryRaw<{ tag: string }[]>`
    SELECT tag FROM item, unnest(tags) AS tag
    WHERE universe_id = ${universeId}::uuid AND removed_at IS NULL
    GROUP BY tag HAVING count(*) >= ${TAG_MIN}`
  return rows.map(({ tag }) => tag).filter(isTag)
}

/** As temporadas de um universo, em ordem. Coleções de filmes não têm. */
export async function seasonsOf(universeId: string) {
  const seasons = await getDb().item.groupBy({
    by: ['season'],
    where: { universeId, season: { not: null } },
    orderBy: { season: 'asc' },
  })
  return seasons.map(({ season }) => season!)
}
