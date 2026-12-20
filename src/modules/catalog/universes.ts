import { getDb } from '@/platform/db'

/** Nome e temporadas de um universo, ou nulo se ele ainda não foi sincronizado. */
export async function getUniverse(slug: string) {
  const db = getDb()
  const [universe, seasons] = await Promise.all([
    db.universe.findUnique({ where: { slug }, select: { originalTitle: true } }),
    db.item.groupBy({
      by: ['season'],
      where: { universe: { slug }, season: { not: null } },
      orderBy: { season: 'asc' },
    }),
  ])
  if (!universe) return null
  return { name: universe.originalTitle, seasons: seasons.map(({ season }) => season!) }
}
