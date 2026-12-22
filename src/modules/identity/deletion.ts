import { leaveEverything } from '@/modules/orbits/departure'
import { runInBackground } from '@/platform/background'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { getAuth } from './auth'
import type { CurrentUser } from './current-user'
import { sendAccountEmail } from './emails'

const ATTEMPTS = { name: 'delete-account', max: 5, windowSeconds: 15 * 60 }
/** Sem senha, a prova é ter entrado com o Google há pouco. */
export const RECENT_SIGN_IN_MS = 10 * 60 * 1000

export const signedInRecently = (user: Pick<CurrentUser, 'sessionStartedAt'>, now = Date.now()) =>
  now - user.sessionStartedAt.getTime() <= RECENT_SIGN_IN_MS

async function confirmIdentity(user: CurrentUser, password: string | undefined) {
  if (!user.hasPassword) {
    if (!signedInRecently(user)) throw new HttpError(403, 'SIGN_IN_AGAIN')
    return
  }
  const account = await getDb().account.findFirst({
    where: { userId: user.id, providerId: 'credential' },
    select: { password: true },
  })
  const { password: hasher } = await getAuth().$context
  const valid =
    !!password && !!account?.password && (await hasher.verify({ hash: account.password, password }))
  if (!valid) throw new HttpError(400, 'INVALID_PASSWORD')
}

export async function deleteAccount(user: CurrentUser, password: string | undefined) {
  if (!(await consumeLimit(ATTEMPTS, user.id))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  await confirmIdentity(user, password)
  await removeAccount(user)
}

/**
 * Apaga a conta na hora. Sessões, senha e segundo fator saem junto com a pessoa, em cascata.
 * Cópias de segurança levam até 14 dias para esquecer (ADR 0011).
 */
export async function removeAccount(user: Pick<CurrentUser, 'id' | 'email'>) {
  await getDb().$transaction(async (tx) => {
    await leaveEverything(tx, user.id)
    await tx.user.delete({ where: { id: user.id } })
  })
  runInBackground(sendAccountEmail('deleted', user.email, '/'))
}

/** Limpeza diária do que venceu e não serve a ninguém. */
export async function purgeExpiredAccess() {
  const db = getDb()
  const now = new Date()
  const sessions = await db.session.deleteMany({ where: { expiresAt: { lt: now } } })
  const verifications = await db.verification.deleteMany({ where: { expiresAt: { lt: now } } })
  // O Better Auth guarda o último acesso em milissegundos; a maior janela dele é de uma hora.
  const day = BigInt(now.getTime() - 24 * 60 * 60 * 1000)
  const rateLimits = await db.rateLimit.deleteMany({ where: { lastRequest: { lt: day } } })
  return {
    sessions: sessions.count,
    verifications: verifications.count,
    rateLimits: rateLimits.count,
  }
}
