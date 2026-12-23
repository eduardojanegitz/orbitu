import type { OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'

/** Quantos itens cada universo tem e em quantos a própria pessoa já votou. Só ela recebe isto. */
export async function getProgress({ orbitId, slot }: OrbitAccess, universeIds: string[]) {
  const rows = await getDb().$queryRaw<{ id: string; total: number; voted: number }[]>`
    SELECT i.universe_id AS id, count(*)::int AS total, count(v.item_id)::int AS voted
    FROM item i LEFT JOIN vote v
      ON v.orbit_id = ${orbitId}::uuid AND v.slot = ${slot}::slot AND v.item_id = i.id
    WHERE i.universe_id = ANY(${universeIds}::uuid[]) AND i.removed_at IS NULL
    GROUP BY i.universe_id`
  return new Map(rows.map(({ id, ...counts }) => [id, counts]))
}
