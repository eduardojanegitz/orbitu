// Mede as leituras e o voto com e sem RLS. Só roda no banco temporário `orbitu_rls`:
//   docker exec orbitu-db-1 createdb -U orbitu orbitu_rls
//   aplicar as migrations e politicas.sql nele; node docs/experimentos/rls/medir.mjs
import { randomUUID } from 'node:crypto'
import pg from 'pg'

const at = (user) => `postgresql://${user}:${user}@127.0.0.1:5433/orbitu_rls`
const owner = new pg.Pool({ connectionString: at('orbitu'), max: 10 })
const app = new pg.Pool({ connectionString: at('rls_app'), max: 10 })
const [ORBITS, ITEMS] = [2000, 236]

const seeded = await owner.query('SELECT count(*)::int AS n FROM vote')
if (!seeded.rows[0].n) {
  await owner.query(`
    INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at)
      SELECT 'u'||n, 'x', 'u'||n||'@example.com', true, now(), now() FROM generate_series(1, ${ORBITS * 2}) n`)
  const universe = randomUUID()
  await owner.query(
    `INSERT INTO universe (id, slug, kind, source, external_id, original_title)
     VALUES ($1, 'x', 'TV_SERIES', 'TMDB', 'x', 'x')`,
    [universe],
  )
  await owner.query(
    `INSERT INTO item (id, universe_id, external_id, original_title, original_language, season, episode, updated_at)
     SELECT gen_random_uuid(), $1, n::text, 'x', 'en', n / 24 + 1, n % 24 + 1, now() FROM generate_series(1, ${ITEMS}) n`,
    [universe],
  )
  await owner.query(`
    WITH o AS (INSERT INTO orbit (id, type, status, activated_at, pair_key)
      SELECT gen_random_uuid(), 'FRIENDS', 'ACTIVE', now(), n::text FROM generate_series(1, ${ORBITS}) n RETURNING id),
    n AS (SELECT id, row_number() OVER () AS n FROM o)
    INSERT INTO orbit_member (orbit_id, slot, user_id)
      SELECT id, 'A'::slot, 'u'||(2 * n - 1) FROM n UNION ALL SELECT id, 'B'::slot, 'u'||(2 * n) FROM n`)
  await owner.query(`
    INSERT INTO vote (orbit_id, slot, item_id, value)
      SELECT m.orbit_id, m.slot, i.id, (ARRAY['LIKE','DISLIKE','MAYBE'])[1 + floor(random() * 3)]::vote_value
      FROM orbit_member m CROSS JOIN item i WHERE random() < 0.5`)
  await owner.query('VACUUM ANALYZE')
}
const members = (
  await owner.query('SELECT orbit_id, slot, user_id FROM orbit_member ORDER BY user_id LIMIT 500')
).rows
const items = (await owner.query('SELECT id FROM item')).rows.map(({ id }) => id)
const universe = (await owner.query('SELECT id FROM universe')).rows[0].id

// --- a proteção
const as = async (user, sql, params) => {
  const db = await app.connect()
  try {
    await db.query('BEGIN')
    if (user) await db.query(`SELECT set_config('app.user_id', $1, true)`, [user])
    return (await db.query(sql, params)).rows
  } finally {
    await db.query('ROLLBACK')
    db.release()
  }
}
const [me] = members
const all = 'SELECT DISTINCT slot FROM vote WHERE orbit_id = $1'
console.log('SQL sem filtro de pessoa, na própria órbita:')
console.log('  dono do banco vê', (await owner.query(all, [me.orbit_id])).rows.length, 'vagas')
console.log('  com RLS vê', (await as(me.user_id, all, [me.orbit_id])).length, 'vaga')
console.log('  com RLS e sem pessoa definida vê', (await as(null, all, [me.orbit_id])).length)

// --- o custo
const mine = 'v.orbit_id = $1 AND v.slot = $2 AND v.item_id = i.id'
const deck = `SELECT i.* FROM item i WHERE i.universe_id = $3 AND NOT EXISTS
  (SELECT 1 FROM vote v WHERE ${mine}) ORDER BY md5($1::text || i.id::text) LIMIT 12`
const votes = `SELECT v.value, i.* FROM vote v JOIN item i ON i.id = v.item_id
  WHERE v.orbit_id = $1 AND v.slot = $2 AND i.universe_id = $3`
const read = (sql) => ({
  plain: (m) => owner.query(sql, [m.orbit_id, m.slot, universe]),
  rls: async (m) => {
    const db = await app.connect()
    try {
      await db.query('BEGIN')
      await db.query(`SELECT set_config('app.user_id', $1, true)`, [m.user_id])
      await db.query(sql, [m.orbit_id, m.slot, universe])
      await db.query('COMMIT')
    } finally {
      db.release()
    }
  },
})
const cast = (pool, secured) => async (m) => {
  const db = await pool.connect()
  const item = items[Math.floor(Math.random() * items.length)]
  try {
    await db.query('BEGIN')
    if (secured) await db.query(`SELECT set_config('app.user_id', $1, true)`, [m.user_id])
    await db.query('SELECT status FROM orbit WHERE id = $1 FOR UPDATE', [m.orbit_id])
    await db.query(
      `INSERT INTO vote (orbit_id, item_id, slot, value) VALUES ($1, $2, $3, 'LIKE')
       ON CONFLICT (orbit_id, item_id, slot) DO UPDATE SET value = 'LIKE'`,
      [m.orbit_id, item, m.slot],
    )
    await db.query(
      secured
        ? 'SELECT is_mutual($1, $2)'
        : `SELECT count(*) = 2 FROM vote WHERE orbit_id = $1 AND item_id = $2 AND value = 'LIKE'`,
      [m.orbit_id, item],
    )
    await db.query('COMMIT')
  } finally {
    db.release()
  }
}
async function measure(run, { workers, seconds = 4 }) {
  const times = []
  const end = performance.now() + seconds * 1000
  await Promise.all(
    Array.from({ length: workers }, async (_, w) => {
      for (let i = w; performance.now() < end; i += workers) {
        const start = performance.now()
        await run(members[i % members.length])
        times.push(performance.now() - start)
      }
    }),
  )
  times.sort((a, b) => a - b)
  const p = (q) => times[Math.floor(times.length * q)].toFixed(2)
  return { 'p50 ms': p(0.5), 'p95 ms': p(0.95), 'por segundo': Math.round(times.length / seconds) }
}
const cases = {
  'baralho': [read(deck).plain, read(deck).rls],
  'meus votos': [read(votes).plain, read(votes).rls],
  'votar': [cast(owner, false), cast(app, true)],
}
for (const workers of [1, 20]) {
  const table = {}
  for (const [name, [plain, rls]] of Object.entries(cases)) {
    await measure(plain, { workers, seconds: 1 })
    // Alternado, para a ordem não favorecer nenhum.
    table[`${name}, hoje`] = await measure(plain, { workers })
    table[`${name}, RLS`] = await measure(rls, { workers })
    table[`${name}, hoje (2ª)`] = await measure(plain, { workers })
    table[`${name}, RLS (2ª)`] = await measure(rls, { workers })
  }
  console.log(`\n${workers} pedido(s) ao mesmo tempo`)
  console.table(table)
}
await owner.end()
await app.end()
