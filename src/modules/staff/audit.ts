import type { Prisma } from '@/generated/prisma/client'
import { getDb } from '@/platform/db'

type Client = Pick<Prisma.TransactionClient, 'auditEntry'>

/** Nomes estáveis: o registro é lido por pessoas, e um nome antigo continua valendo. */
export type AuditAction =
  | 'panel.enter'
  | 'panel.denied'
  | 'role.grant'
  | 'role.revoke'
  | 'report.read'
  | 'report.resolve'
  | 'orbit.end'
  | 'account.view'
  | 'account.suspend'
  | 'account.reactivate'
  | 'account.logout'
  | 'block.remove'
  | 'catalog.add'
  | 'catalog.sync'
  | 'catalog.publish'
  | 'catalog.hide'
  | 'catalog.category'
  | 'category.create'
  | 'category.rename'
  | 'category.move'

type Entry = {
  actorId: string | null
  action: AuditAction
  targetId?: string
  /** Só identificadores e nomes fixos, como o papel. Nunca o texto de uma pessoa. */
  detail?: string
  reason?: string
  refused?: boolean
}

/** Grava na mesma transação da ação, quando há uma: ação e registro existem juntos ou nenhum. */
export const audit = (entry: Entry, client: Client = getDb()) =>
  client.auditEntry.create({
    data: {
      actorId: entry.actorId,
      action: entry.action,
      targetId: entry.targetId ?? null,
      detail: entry.detail ?? null,
      reason: entry.reason ?? null,
      outcome: entry.refused ? 'REFUSED' : 'DONE',
    },
  })

/** Chamado pela limpeza diária: o banco só deixa apagar o que passou de um ano. */
export const purgeOldAudit = async () =>
  (
    await getDb().auditEntry.deleteMany({
      where: { createdAt: { lt: new Date(Date.now() - 366 * 24 * 60 * 60 * 1000) } },
    })
  ).count
