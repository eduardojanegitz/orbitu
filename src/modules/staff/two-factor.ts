import { getDb } from '@/platform/db'
import { audit } from './audit'

/**
 * Desligar o segundo fator tira todos os papéis do painel. Sem isso, quem tivesse a senha e uma
 * sessão aberta religaria o segundo fator com o próprio aplicativo e entraria no painel. Para
 * voltar, outra pessoa da Administração, ou o terminal, dá o papel de novo (ADR 0036).
 */
export async function dropRolesWithoutTwoFactor(userId: string) {
  const db = getDb()
  await db.$transaction(async (tx) => {
    const removed = await tx.staffRole.findMany({
      where: { userId },
      select: { role: true },
      orderBy: { role: 'asc' },
    })
    if (!removed.length) return
    await tx.staffRole.deleteMany({ where: { userId } })
    for (const { role } of removed)
      await audit(
        {
          actorId: userId,
          action: 'role.revoke',
          targetId: userId,
          detail: `${role}:twoFactorOff`,
        },
        tx,
      )
  })
}
