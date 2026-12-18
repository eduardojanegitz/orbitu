import type { OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'

/** Os favoritos da própria pessoa, pelo id do item. A outra nunca recebe nada daqui. */
export async function getFavorites({ orbitId, slot }: OrbitAccess) {
  const rows = await getDb().favorite.findMany({
    where: { orbitId, slot },
    select: { match: { select: { itemId: true } } },
  })
  return new Set(rows.map(({ match }) => match.itemId))
}

/** Não muda nada da dupla: dispensa a trava da órbita. */
export async function setFavorite(
  { orbitId, slot }: OrbitAccess,
  { itemId, favorite }: { itemId: string; favorite: boolean },
) {
  const db = getDb()
  const match = await db.match.findUnique({
    where: { orbitId_itemId: { orbitId, itemId } },
    select: { id: true },
  })
  if (!match) throw new HttpError(404, 'ITEM_NOT_FOUND')
  const key = { matchId: match.id, slot }
  if (favorite) await db.favorite.createMany({ data: [{ ...key, orbitId }], skipDuplicates: true })
  else await db.favorite.deleteMany({ where: key })
}
