import { z } from 'zod'
import type { ExcerptKind, Slot } from '@/generated/prisma/enums'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { endLocked, lockOrbit, lockPair, type OrbitAccess } from './access'
import { exportCutoff } from './departure'
import type { reportSchema } from './rules'

declare const endedProof: unique symbol

/** Órbita encerrada há até 30 dias. Serve só para denunciar e bloquear (decisão 5 da Fase 03). */
export type EndedAccess = {
  readonly orbitId: string
  readonly userId: string
  readonly slot: Slot
  readonly [endedProof]: true
}

const recent = () => ({ status: 'ENDED' as const, endedAt: { gte: exportCutoff() } })

export async function requireEndedAccess(userId: string, orbitId: string): Promise<EndedAccess> {
  const member = z.uuid().safeParse(orbitId).success
    ? await getDb().orbitMember.findUnique({
        where: { orbitId_userId: { orbitId, userId }, orbit: recent() },
        select: { slot: true },
      })
    : null
  if (!member) throw new HttpError(404, 'NOT_FOUND')
  return { orbitId, userId, slot: member.slot } as EndedAccess
}

/** Só as que chegaram a ter duas pessoas e em que a outra ainda tem conta. */
export async function listEnded(userId: string) {
  const db = getDb()
  const rows = await db.orbit.findMany({
    where: {
      ...recent(),
      AND: [{ members: { some: { userId } } }, { members: { some: { userId: { not: userId } } } }],
    },
    select: {
      id: true,
      endedAt: true,
      members: {
        where: { userId: { not: userId } },
        select: { userId: true, user: { select: { name: true } } },
      },
    },
    orderBy: { endedAt: 'desc' },
  })
  const blocks = await db.block.findMany({
    where: { blockerId: userId },
    select: { blockedId: true },
  })
  return rows.map(({ id, endedAt, members: [other] }) => ({
    id,
    endedAt: endedAt!,
    name: other!.user.name,
    blocked: blocks.some(({ blockedId }) => blockedId === other!.userId),
  }))
}

const REPORTS = { name: 'report', max: 10, windowSeconds: 24 * 60 * 60 }

/** A outra pessoa da órbita. Em uma órbita pendente ainda não há ninguém. */
export async function otherMember({ orbitId, userId }: OrbitAccess | EndedAccess) {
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
  /** Já conferidos por `copyExcerpts`, no módulo chat. */
  excerpts: { kind: ExcerptKind; text: string; sentAt: Date }[] = [],
) {
  if (!(await consumeLimit(REPORTS, userId))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  await getDb().report.create({
    data: {
      reporterId: userId,
      reportedId: otherId,
      orbitId,
      reason,
      details: details || null,
      excerpts: { create: excerpts },
    },
  })
}
