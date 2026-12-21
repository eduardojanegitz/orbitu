import type { ReportResolution } from '@/generated/prisma/enums'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { endLocked, lockOrbit, type Tx } from './access'

/**
 * O que a moderação lê e muda em denúncias, órbitas e bloqueios (ADR 0037). Quem chama é o
 * módulo `staff`, que confere o papel e registra cada passo. Nada aqui lê votos ou conversas:
 * os trechos são cópias feitas na hora da denúncia.
 */

const person = { select: { id: true, name: true, email: true } } as const
const summary = {
  id: true,
  createdAt: true,
  reason: true,
  details: true,
  resolvedAt: true,
  resolution: true,
  orbitId: true,
  reportedName: true,
  reportedEmail: true,
  reporter: person,
  reported: person,
  orbit: { select: { status: true } },
  _count: { select: { excerpts: true } },
} as const

/** As abertas primeiro, da mais antiga à mais nova; depois as resolvidas, das mais recentes. */
export async function listReports() {
  const db = getDb()
  const [open, resolved] = await Promise.all([
    db.report.findMany({
      where: { resolvedAt: null },
      select: summary,
      orderBy: { createdAt: 'asc' },
    }),
    db.report.findMany({
      where: { resolvedAt: { not: null } },
      select: summary,
      orderBy: { resolvedAt: 'desc' },
      take: 100,
    }),
  ])
  return { open, resolved }
}

export const getReport = (id: string) =>
  getDb().report.findUnique({ where: { id }, select: summary })

export const reportExcerpts = (reportId: string) =>
  getDb().reportExcerpt.findMany({
    where: { reportId },
    select: { kind: true, text: true, sentAt: true },
    orderBy: { sentAt: 'asc' },
  })

export async function resolveReport(tx: Tx, id: string, resolution: ReportResolution) {
  const { count } = await tx.report.updateMany({
    where: { id, resolvedAt: null },
    data: { resolvedAt: new Date(), resolution },
  })
  if (!count) throw new HttpError(409, 'ALREADY_RESOLVED')
}

/** Encerra como se alguém tivesse saído: sem aviso nem motivo para os dois. */
export async function endOrbitForSafety(tx: Tx, orbitId: string) {
  if ((await lockOrbit(tx, orbitId)) !== 'ACTIVE') throw new HttpError(409, 'ORBIT_ALREADY_ENDED')
  await endLocked(tx, orbitId)
}

/** Convites abertos de quem foi suspenso deixam de valer. */
export const closeInvitesOf = (tx: Tx, userId: string) =>
  tx.invite.updateMany({
    where: { closedAt: null, orbit: { members: { some: { userId } } } },
    data: { closedAt: new Date() },
  })

export const blocksBy = (userId: string) =>
  getDb().block.findMany({
    where: { blockerId: userId },
    select: { createdAt: true, blocked: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  })

export async function removeBlock(tx: Tx, blockerId: string, blockedId: string) {
  const { count } = await tx.block.deleteMany({ where: { blockerId, blockedId } })
  if (!count) throw new HttpError(409, 'NOT_BLOCKED')
}

/** Quem a Moderação pode ver: quem denunciou ou foi denunciado. */
export const inSomeReport = async (userId: string) =>
  (await getDb().report.count({
    where: { OR: [{ reporterId: userId }, { reportedId: userId }] },
  })) > 0

export const reportsAbout = (userId: string) =>
  getDb().report.findMany({
    where: { OR: [{ reporterId: userId }, { reportedId: userId }] },
    select: { id: true, createdAt: true, reason: true, resolvedAt: true, reportedId: true },
    orderBy: { createdAt: 'desc' },
  })

/** Denúncia analisada sai 180 dias depois (ADR 0017). Aberta nunca sai sozinha. */
export const purgeResolvedReports = async () =>
  (
    await getDb().report.deleteMany({
      where: { resolvedAt: { lt: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000) } },
    })
  ).count
