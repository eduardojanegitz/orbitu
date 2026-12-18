import type { OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'

/**
 * O que a outra pessoa escreveu ou mudou nos planos desde a última leitura. Card de match não
 * conta: não tem autor. Mensagem apagada antes de ser lida também não.
 */
export async function countUnread(userId: string, orbitId?: string) {
  const rows = await getDb().$queryRaw<{ orbit_id: string; count: number }[]>`
    SELECT m.orbit_id, count(*)::int AS count
    FROM orbit_member me
    JOIN message m ON m.orbit_id = me.orbit_id AND m.seq > me.read_seq AND m.slot <> me.slot
    WHERE me.user_id = ${userId}
      AND (${orbitId ?? null}::uuid IS NULL OR me.orbit_id = ${orbitId ?? null}::uuid)
      AND (m.kind <> 'TEXT' OR m.text IS NOT NULL)
    GROUP BY m.orbit_id`
  return new Map(rows.map(({ orbit_id, count }) => [orbit_id, count]))
}

export const getUnread = async ({ userId, orbitId }: OrbitAccess) =>
  (await countUnread(userId, orbitId)).get(orbitId) ?? 0

export const getReadSeq = async ({ orbitId, slot }: OrbitAccess) =>
  (
    await getDb().orbitMember.findUniqueOrThrow({
      where: { orbitId_slot: { orbitId, slot } },
      select: { readSeq: true },
    })
  ).readSeq

/** Só avança, e nunca além do que existe. Fica com quem leu: não há "visto". */
export async function markRead({ orbitId, slot }: OrbitAccess, seq: number) {
  const db = getDb()
  if (!(await db.message.count({ where: { orbitId, seq } }))) return
  await db.orbitMember.updateMany({
    where: { orbitId, slot, readSeq: { lt: seq } },
    data: { readSeq: seq },
  })
}
