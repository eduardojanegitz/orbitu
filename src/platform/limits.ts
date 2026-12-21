import { createHmac } from 'node:crypto'
import { getDb } from './db'
import { readEnv } from './env'
import { countUsage } from './usage'

export type Limit = { name: string; max: number; windowSeconds: number }

/** Conta a tentativa em um único comando, para requisições simultâneas não passarem juntas. */
export async function consumeLimit({ name, max, windowSeconds }: Limit, subject: string) {
  const key = createHmac('sha256', readEnv().BETTER_AUTH_SECRET)
    .update(`limit:${name}:${subject}`)
    .digest('base64url')
  const db = getDb()
  const [row] = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO attempt_limit AS l (key, count, reset_at)
    VALUES (${key}, 1, now() + make_interval(secs => ${windowSeconds}::int))
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN l.reset_at <= now() THEN 1 ELSE l.count + 1 END,
      reset_at = CASE WHEN l.reset_at <= now() THEN excluded.reset_at ELSE l.reset_at END
    RETURNING count`
  // Limpeza oportunista: cada janela nova remove as vencidas.
  if (row!.count === 1) await db.$executeRaw`DELETE FROM attempt_limit WHERE reset_at < now()`
  if (row!.count <= max) return true
  await countUsage('LIMIT_REFUSED')
  return false
}

export const purgeExpiredLimits = async () =>
  (await getDb().attemptLimit.deleteMany({ where: { resetAt: { lt: new Date() } } })).count
