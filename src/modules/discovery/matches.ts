import { imageUrl, presentTexts } from '@/modules/catalog/present'
import type { OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'

/**
 * Os matches da órbita, iguais para as duas pessoas. Os mais novos vêm primeiro, mas a hora não
 * sai daqui: ela diria quando alguém votou. Um match desfeito não diz quem o desfez.
 */
export async function getMatches({ orbitId }: OrbitAccess) {
  const rows = await getDb().match.findMany({
    where: { orbitId },
    select: { status: true, item: true },
    orderBy: [{ activatedAt: 'desc' }, { id: 'asc' }],
  })
  return rows.map(({ status, item }) => {
    const { title, titleLanguage } = presentTexts(item)
    return {
      id: item.id,
      title,
      titleLanguage,
      season: item.season,
      episode: item.episode,
      image: imageUrl(item.imagePath, 300),
      active: status === 'ACTIVE',
    }
  })
}
