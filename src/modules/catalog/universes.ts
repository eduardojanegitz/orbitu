import type { UniverseKind } from '@/generated/prisma/enums'
import { getDb } from '@/platform/db'

export type UniverseChoice = {
  id: string
  slug: string
  name: string
  kind: UniverseKind
  category: string | null
  /** Criado pela própria órbita: aparece só para ela, no grupo "Da órbita". */
  own?: boolean
}

/**
 * O que as pessoas podem escolher: publicados, já sincronizados e com itens, agrupados pela
 * ordem das categorias. Universo oculto some daqui, mas votos e matches dele continuam.
 */
export async function listPublished(): Promise<UniverseChoice[]> {
  const rows = await getDb().universe.findMany({
    where: {
      source: 'TMDB',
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
    .map(({ id, slug, kind, name, category }) => ({ id, slug, kind, name, category }))
}

/** Os da órbita com pelo menos um item, na ordem de criação. Nenhuma outra órbita os vê. */
async function listOwn(orbitId: string): Promise<UniverseChoice[]> {
  const rows = await getDb().universe.findMany({
    where: { orbitId, source: 'ORBIT', removedAt: null, items: { some: { removedAt: null } } },
    select: { id: true, slug: true, kind: true, title: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
  return rows.map(({ title, ...rest }) => ({
    ...rest,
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

/** As temporadas de um universo, em ordem. Coleções de filmes não têm. */
export async function seasonsOf(universeId: string) {
  const seasons = await getDb().item.groupBy({
    by: ['season'],
    where: { universeId, season: { not: null } },
    orderBy: { season: 'asc' },
  })
  return seasons.map(({ season }) => season!)
}
