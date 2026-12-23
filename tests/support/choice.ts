import { Client } from 'pg'
import { testEnv } from './test-env'

/**
 * Deixa as pessoas de uma órbita já em um universo, como quem escolheu antes: quase todo teste
 * começa pelos episódios fictícios. `null` volta ao começo, quando Descobrir pergunta qual abrir.
 */
export async function startIn(orbit: string, slug: string | null = 'friends') {
  const db = new Client({ connectionString: testEnv.DATABASE_URL })
  await db.connect()
  const { rowCount } = await db.query(
    `UPDATE orbit_member SET universe_id = (SELECT id FROM universe WHERE slug = $2)
     WHERE orbit_id = $1::uuid`,
    [orbit, slug],
  )
  await db.end()
  if (!rowCount) throw new Error(`Órbita inexistente: ${orbit}`)
}
