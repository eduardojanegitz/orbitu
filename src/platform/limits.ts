import { createHmac } from 'node:crypto'
import { getDb } from './db'
import { readEnv } from './env'
import { countUsage } from './usage'

export type Limit = { name: string; max: number; windowSeconds: number }

const keyOf = (name: string, subject: string) =>
  createHmac('sha256', readEnv().BETTER_AUTH_SECRET)
    .update(`limit:${name}:${subject}`)
    .digest('base64url')

/** Conta a tentativa em um único comando, para requisições simultâneas não passarem juntas. */
export async function consumeLimit(limit: Limit, subject: string) {
  if (await tryLimit(limit, subject)) return true
  await countUsage('LIMIT_REFUSED')
  return false
}

/** O mesmo, sem anotar a recusa: para quando ainda há outra vaga a tentar. */
export async function tryLimit({ name, max, windowSeconds }: Limit, subject: string) {
  const key = keyOf(name, subject)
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
  return row!.count <= max
}

// O dia da Resend começa à meia-noite UTC, 21h em Brasília. As vagas seguem o mesmo relógio.
const today = () => new Date().toISOString().slice(0, 10)

/** Limite do serviço inteiro, por dia. */
export const daily = (name: string, max: number): Limit => ({
  name: `${name}-${today()}`,
  max,
  windowSeconds: 24 * 3600,
})
export const EVERYONE = 'all'

/** Quanto já foi gasto, sem gastar. */
export async function readLimit({ name }: Limit, subject: string) {
  const row = await getDb().attemptLimit.findUnique({ where: { key: keyOf(name, subject) } })
  return row && row.resetAt > new Date() ? row.count : 0
}

export const purgeExpiredLimits = async () =>
  (await getDb().attemptLimit.deleteMany({ where: { resetAt: { lt: new Date() } } })).count
