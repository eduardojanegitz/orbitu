import type { z } from 'zod'
import { sendAccountEmail } from '@/modules/identity/emails'
import {
  describeAccount,
  endSessions,
  findAccountId,
  setSuspended,
} from '@/modules/identity/suspension'
import {
  blocksBy,
  closeInvitesOf,
  endOrbitForSafety,
  getReport,
  inSomeReport,
  removeBlock,
  reportExcerpts,
  reportsAbout,
  resolveReport,
} from '@/modules/orbits/moderation'
import { runInBackground } from '@/platform/background'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import type { Staff } from './access'
import { audit } from './audit'
import { can, type resolveSchema, type suspendSchema, type unblockSchema } from './rules'

const notFound = () => new HttpError(404, 'NOT_FOUND')

async function requireReport(id: string) {
  const report = await getReport(id).catch(() => null) // id que não é uuid
  if (!report) throw notFound()
  return report
}

/** Ler trechos exige um motivo a cada vez, e o motivo fica no registro antes da leitura. */
export async function readExcerpts(staff: Staff, reportId: string, reason: string) {
  await requireReport(reportId)
  await audit({ actorId: staff.id, action: 'report.read', targetId: reportId, reason })
  return { excerpts: await reportExcerpts(reportId) }
}

export async function resolve(staff: Staff, id: string, input: z.infer<typeof resolveSchema>) {
  await requireReport(id)
  await getDb().$transaction(async (tx) => {
    await resolveReport(tx, id, input.resolution)
    await audit(
      {
        actorId: staff.id,
        action: 'report.resolve',
        targetId: id,
        detail: input.resolution,
        reason: input.reason,
      },
      tx,
    )
  })
}

export async function endReportedOrbit(staff: Staff, id: string, reason: string) {
  const { orbitId } = await requireReport(id)
  if (!orbitId) throw new HttpError(409, 'ORBIT_ALREADY_ENDED')
  await getDb().$transaction(async (tx) => {
    await endOrbitForSafety(tx, orbitId)
    await audit(
      { actorId: staff.id, action: 'orbit.end', targetId: orbitId, detail: `report:${id}`, reason },
      tx,
    )
  })
}

/** A Administração alcança qualquer conta; a Moderação, só quem está numa denúncia. */
async function reachable(staff: Staff, userId: string) {
  if (!can(staff.roles, 'anyAccount') && !(await inSomeReport(userId).catch(() => false)))
    return null
  return describeAccount(userId).catch(() => null)
}

async function requireAccount(staff: Staff, userId: string) {
  const account = await reachable(staff, userId)
  if (!account) throw notFound()
  return account
}

export async function findAccount(staff: Staff, email: string) {
  const id = await findAccountId(email)
  if (!id || !(await reachable(staff, id))) throw new HttpError(422, 'UNKNOWN_ACCOUNT')
  return { id }
}

/** Para a tela da conta. Abrir a conta fica no registro. */
export async function viewAccount(staff: Staff, userId: string) {
  const account = await reachable(staff, userId)
  if (!account) return null
  await audit({ actorId: staff.id, action: 'account.view', targetId: userId })
  const moderator = can(staff.roles, 'moderate')
  const [blocks, reports] = moderator
    ? await Promise.all([blocksBy(userId), reportsAbout(userId)])
    : [[], []]
  return { account, moderator, blocks, reports }
}

export async function suspend(
  staff: Staff,
  userId: string,
  { suspended, reason }: z.infer<typeof suspendSchema>,
) {
  const account = await requireAccount(staff, userId)
  const action = suspended ? 'account.suspend' : 'account.reactivate'
  // Quem tem papel perde o papel antes, pela Administração: a Moderação não tira ninguém dela.
  if (suspended && (account.hasRole || userId === staff.id)) {
    await audit({
      actorId: staff.id,
      action,
      targetId: userId,
      detail: 'hasRole',
      reason,
      refused: true,
    })
    throw new HttpError(422, 'HAS_ROLE')
  }
  if (!!account.suspendedAt === suspended) throw new HttpError(409, 'NOTHING_TO_CHANGE')
  await getDb().$transaction(async (tx) => {
    await setSuspended(tx, userId, suspended)
    if (suspended) await closeInvitesOf(tx, userId)
    await audit({ actorId: staff.id, action, targetId: userId, reason }, tx)
  })
  runInBackground(
    suspended
      ? sendAccountEmail('suspended', account.email, '/privacidade')
      : sendAccountEmail('reactivated', account.email, '/entrar'),
  )
}

export async function logoutAccount(staff: Staff, userId: string, reason: string) {
  await requireAccount(staff, userId)
  await getDb().$transaction(async (tx) => {
    const count = await endSessions(tx, userId)
    await audit(
      {
        actorId: staff.id,
        action: 'account.logout',
        targetId: userId,
        detail: String(count),
        reason,
      },
      tx,
    )
  })
}

/** Só a pedido de quem bloqueou. A órbita antiga não volta. */
export async function unblock(
  staff: Staff,
  blockerId: string,
  { blockedId, reason }: z.infer<typeof unblockSchema>,
) {
  await requireAccount(staff, blockerId)
  await getDb().$transaction(async (tx) => {
    await removeBlock(tx, blockerId, blockedId)
    await audit(
      { actorId: staff.id, action: 'block.remove', targetId: blockerId, detail: blockedId, reason },
      tx,
    )
  })
}
