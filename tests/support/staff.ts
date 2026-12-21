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
