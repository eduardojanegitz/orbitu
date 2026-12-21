import type { z } from 'zod'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import type { Staff } from './access'
import { audit } from './audit'
import { can, type roleChangeSchema } from './rules'

/** Quem tem papel, para a tela de papéis. Só nome, e-mail, papéis e se já ligou o segundo fator. */
export async function listStaff() {
  const people = await getDb().user.findMany({
    where: { staffRoles: { some: {} } },
    select: {
      id: true,
      name: true,
      email: true,
      twoFactorEnabled: true,
      staffRoles: { select: { role: true }, orderBy: { role: 'asc' } },
    },
    orderBy: { name: 'asc' },
  })
  return people.map(({ staffRoles, ...person }) => ({
    ...person,
    roles: staffRoles.map(({ role }) => role),
  }))
}

/** Dá ou tira um papel. Ninguém muda os próprios: cada papel novo passa por uma segunda pessoa. */
export async function changeRole(staff: Staff, change: z.infer<typeof roleChangeSchema>) {
  const db = getDb()
  const action = change.granted ? 'role.grant' : 'role.revoke'
  const target = await db.user.findUnique({ where: { email: change.email }, select: { id: true } })
  // A recusa fica registrada fora de transação: se fosse dentro, seria desfeita junto.
  if (!target || target.id === staff.id) {
    await audit({
      actorId: staff.id,
      action,
      targetId: target?.id,
      detail: `${change.role}:${target ? 'self' : 'unknown'}`,
      reason: change.reason,
      refused: true,
    })
    throw new HttpError(422, target ? 'OWN_ROLE' : 'UNKNOWN_ACCOUNT')
  }
  const key = { userId: target.id, role: change.role }
  await db.$transaction(async (tx) => {
    if (change.granted)
      await tx.staffRole.upsert({ where: { userId_role: key }, create: key, update: {} })
    else await tx.staffRole.deleteMany({ where: key })
    await audit(
      {
        actorId: staff.id,
        action,
        targetId: target.id,
        detail: change.role,
        reason: change.reason,
      },
      tx,
    )
  })
}

const PAGE = 200

/** O registro: inteiro para a Administração, só as próprias ações para os demais papéis. */
export async function readAudit(staff: Staff) {
  const whole = can(staff.roles, 'readWholeAudit')
  const db = getDb()
  const entries = await db.auditEntry.findMany({
    where: whole ? {} : { actorId: staff.id },
    orderBy: { createdAt: 'desc' },
    take: PAGE,
  })
  // Nomes de quem aparece, para leitura; quem excluiu a conta fica só com o identificador.
  const ids = [...new Set(entries.flatMap(({ actorId, targetId }) => [actorId, targetId]))]
  const names = new Map(
    (
      await db.user.findMany({
        where: { id: { in: ids.filter((id): id is string => !!id) } },
        select: { id: true, name: true, email: true },
      })
    ).map(({ id, name, email }) => [id, `${name} <${email}>`]),
  )
  return {
    whole,
    limit: PAGE,
    entries: entries.map((entry) => ({
      id: entry.id,
      at: entry.createdAt,
      action: entry.action,
      actor: entry.actorId ? (names.get(entry.actorId) ?? entry.actorId) : null,
      target: entry.targetId ? (names.get(entry.targetId) ?? entry.targetId) : null,
      detail: entry.detail,
      reason: entry.reason,
      refused: entry.outcome === 'REFUSED',
    })),
  }
}
