import { getDb } from '@/platform/db'

/** Nome e temporadas de um universo, ou nulo se ele ainda não foi sincronizado. */
export async function getUniverse(slug: string) {
  const db = getDb()
  const universe = await db.universe.findUnique({
    where: { slug },
    select: { id: true, originalTitle: true },
  })
  if (!universe) return null
  const seasons = await db.item.groupBy({
    by: ['season'],
    where: { universeId: universe.id, season: { not: null } },
    orderBy: { season: 'asc' },
  })
  return { name: universe.originalTitle, seasons: seasons.map(({ season }) => season!) }
}
