import { expect } from 'vitest'
import { getDb } from '@/platform/db'

/** Verdade esperada: match ativo se, e só se, os dois curtiram; cada mudança gerou um aviso. */
export async function expectConsistent(orbitId: string) {
  const db = getDb()
  const wrong = await db.$queryRaw`
    SELECT item_id FROM (SELECT item_id FROM vote WHERE orbit_id = ${orbitId}::uuid AND value = 'LIKE'
      GROUP BY 1 HAVING count(*) = 2) l
    FULL JOIN (SELECT item_id FROM match WHERE orbit_id = ${orbitId}::uuid AND status = 'ACTIVE') m
    USING (item_id) WHERE l IS NULL OR m IS NULL`
  expect(wrong).toEqual([])
  const matches = await db.match.findMany({ where: { orbitId }, include: { events: true } })
  for (const { status, events } of matches)
    expect(events.length % 2).toBe(status === 'ACTIVE' ? 1 : 0)
}

export async function inParallel<T>(list: T[], width: number, run: (item: T) => Promise<unknown>) {
  const queue = [...list]
  const worker = async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) await run(next)
  }
  await Promise.all(Array.from({ length: width }, worker))
}
