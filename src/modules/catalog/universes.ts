import type { UniverseKind } from '@/generated/prisma/enums'
import { getDb } from '@/platform/db'

export type UniverseChoice = {
  id: string
  slug: string
  name: string
  kind: UniverseKind
  category: string | null
}

/**
 * O que as pessoas podem escolher: publicados, já sincronizados e com itens, agrupados pela
 * ordem das categorias. Universo oculto some daqui, mas votos e matches dele continuam.
 */
export async function listPublished(): Promise<UniverseChoice[]> {
  const rows = await getDb().universe.findMany({
    where: { publishedAt: { not: null }, syncedAt: { not: null }, items: { some: {} } },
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
    .map(({ id, slug, kind, name, category }) => ({ id, slug, kind, name, category }))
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
