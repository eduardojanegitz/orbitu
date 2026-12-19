import { createHmac } from 'node:crypto'
import { Client } from 'pg'
import { testEnv } from './test-env'

/** Zera o limite de exportações da dupla: a varredura baixa o arquivo mais vezes que uma pessoa. */
export async function allowExports(orbit: string) {
  const db = new Client({ connectionString: testEnv.DATABASE_URL })
  await db.connect()
  const { rows } = await db.query<{ user_id: string }>(
    'SELECT user_id FROM orbit_member WHERE orbit_id = $1',
    [orbit],
  )
  const keys = rows.map(({ user_id }) =>
    createHmac('sha256', testEnv.BETTER_AUTH_SECRET)
      .update(`limit:export:${user_id}`)
      .digest('base64url'),
  )
  await db.query('DELETE FROM attempt_limit WHERE key = ANY($1)', [keys])
  await db.end()
}
