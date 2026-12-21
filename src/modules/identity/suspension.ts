import type { Prisma } from '@/generated/prisma/client'
import { getDb } from '@/platform/db'

type Tx = Prisma.TransactionClient

/**
 * Suspende ou reativa. Suspender encerra todas as sessões; o gancho de sessão do `auth` recusa
 * as novas, por senha ou Google, enquanto houver data (ADR 0037).
 */
export async function setSuspended(tx: Tx, userId: string, suspended: boolean) {
  await tx.user.update({
    where: { id: userId },
    data: { suspendedAt: suspended ? new Date() : null },
  })
  if (suspended) await tx.session.deleteMany({ where: { userId } })
}

export const endSessions = async (tx: Tx, userId: string) =>
  (await tx.session.deleteMany({ where: { userId } })).count

export const findAccountId = async (email: string) =>
  (await getDb().user.findUnique({ where: { email }, select: { id: true } }))?.id

/** O que o painel mostra de uma conta: nada de preferências, órbitas, votos ou conversas. */
export async function describeAccount(userId: string) {
  const db = getDb()
  const [user, sessions] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        suspendedAt: true,
        _count: { select: { staffRoles: true } },
      },
    }),
    db.session.findMany({
      where: { userId },
      select: { createdAt: true },
      orderBy: { createdAt: 'desc' },
    }),
  ])
  if (!user) return null
  const { _count, ...rest } = user
  return {
    ...rest,
    hasRole: _count.staffRoles > 0,
    sessions: sessions.length,
    // As sessões não se renovam: a mais nova é a última entrada.
    lastEntry: sessions[0]?.createdAt ?? null,
  }
}
