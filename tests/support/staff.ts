import { Client } from 'pg'
import { testEnv } from './test-env'

/** Papel dado direto no banco de testes, como faria o comando `npm run staff`. */
export async function grantRole(email: string, role: string) {
  const db = new Client({ connectionString: testEnv.DATABASE_URL })
  await db.connect()
  await db.query(
    `INSERT INTO staff_role (user_id, role)
     SELECT id, $2::staff_role_name FROM "user" WHERE email = $1`,
    [email, role],
  )
  await db.end()
}

/** Denúncia de Lia contra Téo na órbita, com um trecho, como faria a tela de denúncia. */
export async function fileReport(orbit: string) {
  const db = new Client({ connectionString: testEnv.DATABASE_URL })
  await db.connect()
  const { rows } = await db.query<{ id: string; name: string; email: string }>(
    `SELECT u.id, u.name, u.email FROM orbit_member m JOIN "user" u ON u.id = m.user_id
     WHERE m.orbit_id = $1`,
    [orbit],
  )
  const lia = rows.find(({ name }) => name === 'Lia')!
  const teo = rows.find(({ name }) => name === 'Téo')!
  const { rows: created } = await db.query<{ id: string }>(
    `INSERT INTO report (id, reporter_id, reported_id, orbit_id, reason, details)
     VALUES (gen_random_uuid(), $1, $2, $3, 'HARASSMENT', 'Ele me ameaçou na conversa.')
     RETURNING id`,
    [lia.id, teo.id, orbit],
  )
  await db.query(
    `INSERT INTO report_excerpt (id, report_id, text, sent_at)
     VALUES (gen_random_uuid(), $1, 'trecho ofensivo copiado', now())`,
    [created[0]!.id],
  )
  await db.end()
  return { report: created[0]!.id, teoEmail: teo.email, liaId: lia.id }
}
