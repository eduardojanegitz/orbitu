import type { z } from 'zod'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { endLocked, lockOrbit, lockPair, type OrbitAccess } from './access'
import type { reportSchema } from './rules'

const REPORTS = { name: 'report', max: 10, windowSeconds: 24 * 60 * 60 }

/** A outra pessoa da órbita. Em uma órbita pendente ainda não há ninguém. */
export async function otherMember({ orbitId, userId }: OrbitAccess) {
  const member = await getDb().orbitMember.findFirst({
    where: { orbitId, userId: { not: userId } },
    select: { userId: true },
  })
  if (!member) throw new HttpError(409, 'ORBIT_CHANGED')
  return member.userId
}

/**
 * Encerra a órbita do par e impede novos convites nos dois sentidos. A outra pessoa só percebe que
 * a órbita terminou. Começa pela trava do par porque também vale sem órbita, ao recusar um convite.
 */
export const blockPerson = (userId: string, otherId: string) =>
  getDb().$transaction(async (tx) => {
    await lockPair(tx, userId, otherId)
    await tx.block.createMany({
      data: { blockerId: userId, blockedId: otherId },
      skipDuplicates: true,
    })
    const shared = await tx.orbit.findMany({
      where: {
        status: 'ACTIVE',
        AND: [{ members: { some: { userId } } }, { members: { some: { userId: otherId } } }],
      },
      select: { id: true },
    })
    for (const { id } of shared) if ((await lockOrbit(tx, id)) === 'ACTIVE') await endLocked(tx, id)
  })

/** A denúncia não avisa a outra pessoa nem muda a órbita. */
export async function reportPerson(
  userId: string,
  otherId: string,
  orbitId: string,
  { reason, details }: z.infer<typeof reportSchema>,
) {
  if (!(await consumeLimit(REPORTS, userId))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  await getDb().report.create({
    data: { reporterId: userId, reportedId: otherId, orbitId, reason, details: details || null },
  })
}
