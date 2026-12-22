import { cache } from 'react'
import type { OrbitType } from '@/generated/prisma/enums'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { changeOrbit, endLocked, type OrbitAccess } from './access'
import { openInvite } from './invites'

const CREATED = { name: 'orbit-created', max: 20, windowSeconds: 60 * 60 }

export async function createOrbit(userId: string, input: { type: OrbitType; nickname: string }) {
  if (!(await consumeLimit(CREATED, userId))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  return getDb().$transaction(async (tx) => {
    const { id } = await tx.orbit.create({
      data: { ...input, members: { create: { slot: 'A', userId } } },
      select: { id: true },
    })
    await openInvite(tx, id)
    return id
  })
}

const summary = (userId: string) =>
  ({
    id: true,
    type: true,
    status: true,
    nickname: true,
    activatedAt: true,
    members: {
      where: { userId: { not: userId } },
      select: { user: { select: { name: true, avatar: true } } },
    },
  }) as const

type Row = {
  id: string
  type: OrbitType
  status: string
  nickname: string | null
  activatedAt: Date | null
  members: { user: { name: string; avatar: string | null } }[]
}

/** Só o nome e o avatar da outra pessoa. Enquanto ela não aceita, o apelido dado por quem convidou. */
const present = ({ members, nickname, status, ...orbit }: Row) => ({
  ...orbit,
  active: status === 'ACTIVE',
  other: members[0]?.user.name ?? nickname ?? '',
  otherAvatar: members[0]?.user.avatar ?? null,
})

export async function listOrbits(userId: string) {
  const rows = await getDb().orbit.findMany({
    where: { status: { not: 'ENDED' }, members: { some: { userId } } },
    select: summary(userId),
    orderBy: { createdAt: 'desc' },
  })
  return rows.map(present)
}

/** Layout e página perguntam a mesma coisa no mesmo pedido: só a primeira vai ao banco. */
export const getOrbit = cache(async ({ orbitId, userId }: OrbitAccess) =>
  present(
    await getDb().orbit.findUniqueOrThrow({ where: { id: orbitId }, select: summary(userId) }),
  ),
)

export const endOrbit = (access: OrbitAccess) =>
  changeOrbit(access, (tx) => endLocked(tx, access.orbitId), { always: true })
