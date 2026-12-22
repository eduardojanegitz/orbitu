import { createHmac } from 'node:crypto'
import { Client } from 'pg'
import { testEnv } from './test-env'

const keyOf = (name: string, subject: string) =>
  createHmac('sha256', testEnv.BETTER_AUTH_SECRET)
    .update(`limit:${name}:${subject}`)
    .digest('base64url')

async function withDb<T>(action: (db: Client) => Promise<T>) {
  const db = new Client({ connectionString: testEnv.DATABASE_URL })
  await db.connect()
  try {
    return await action(db)
  } finally {
    await db.end()
  }
}

/** Zera o limite de exportações da dupla: a varredura baixa o arquivo mais vezes que uma pessoa. */
export const allowExports = (orbit: string) =>
  withDb(async (db) => {
    const { rows } = await db.query<{ user_id: string }>(
      'SELECT user_id FROM orbit_member WHERE orbit_id = $1',
      [orbit],
    )
    await db.query('DELETE FROM attempt_limit WHERE key = ANY($1)', [
      rows.map(({ user_id }) => keyOf('export', user_id)),
    ])
  })

/** Deixa um limite com `count` tentativas já gastas, sem repetir a ação milhares de vezes. */
export const spend = (name: string, subject: string, count: number) =>
  withDb((db) =>
    db.query(
      `INSERT INTO attempt_limit (key, count, reset_at) VALUES ($1, $2, now() + interval '1 hour')
       ON CONFLICT (key) DO UPDATE SET count = excluded.count, reset_at = excluded.reset_at`,
      [keyOf(name, subject), count],
    ),
  )
