// Papéis do painel pelo terminal: só para criar o primeiro administrador ou recuperar o acesso.
// Fora disso, use a tela de papéis, que exige uma segunda pessoa. Cada mudança fica no registro.
//   npm run staff -- list
//   npm run staff -- grant E-MAIL PAPEL "motivo"     PAPEL: OPERATIONS, EDITOR, MODERATION, ADMINISTRATION
//   npm run staff -- revoke E-MAIL PAPEL "motivo"
// As duas últimas só mostram o que fariam; com --confirm, fazem.
import { randomUUID } from 'node:crypto'
import pg from 'pg'
import { run, setting } from './settings.mjs'

const ROLES = ['OPERATIONS', 'EDITOR', 'MODERATION', 'ADMINISTRATION']
const plain = (text) =>
  text.replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '')

async function list(db) {
  const { rows } = await db.query(`
    SELECT u.name, u.email, u.two_factor_enabled, array_agg(r.role::text ORDER BY r.role) AS roles
    FROM staff_role r JOIN "user" u ON u.id = r.user_id
    GROUP BY u.id ORDER BY u.name`)
  for (const row of rows)
    console.log(
      plain(
        `${row.name} <${row.email}>: ${row.roles.join(', ')}${row.two_factor_enabled ? '' : ' (segundo fator desligado: ainda não entra)'}`,
      ),
    )
  console.log(`${rows.length} pessoa(s) com papel.`)
}

async function change(db, granted, [email, role, reason], confirmed) {
  if (!email || !ROLES.includes(role))
    throw new Error(`informe o e-mail e um papel: ${ROLES.join(', ')}.`)
  if (!reason || reason.trim().length < 10)
    throw new Error('escreva o motivo, com pelo menos 10 letras.')
  const { rows } = await db.query('SELECT id, name FROM "user" WHERE lower(email) = lower($1)', [
    email,
  ])
  if (!rows[0]) throw new Error('não há conta com esse e-mail.')
  const { id, name } = rows[0]
  console.log(plain(`${granted ? 'Dar' : 'Tirar'} ${role} ${granted ? 'a' : 'de'} ${name}.`))
  if (!confirmed) return console.log('Nada mudou. Para fazer, repita com --confirm.')
  await db.query('BEGIN')
  try {
    if (granted)
      await db.query(
        'INSERT INTO staff_role (user_id, role) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [id, role],
      )
    else await db.query('DELETE FROM staff_role WHERE user_id = $1 AND role = $2', [id, role])
    await db.query(
      `INSERT INTO audit_entry (id, actor_id, action, target_id, detail, reason, outcome)
       VALUES ($1, NULL, $2, $3, $4, $5, 'DONE')`,
      [randomUUID(), granted ? 'role.grant' : 'role.revoke', id, role, reason.trim()],
    )
    await db.query('COMMIT')
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  }
  console.log(
    'Feito e registrado. Para entrar no painel, a pessoa precisa de senha e segundo fator.',
  )
}

const actions = {
  list,
  grant: (db, args, confirmed) => change(db, true, args, confirmed),
  revoke: (db, args, confirmed) => change(db, false, args, confirmed),
}

await run(async () => {
  const [name, ...rest] = process.argv.slice(2)
  if (!Object.hasOwn(actions, name ?? '')) throw new Error('use list, grant ou revoke.')
  const db = new pg.Client({ connectionString: setting('BETA_DATABASE_URL_DIRECT') })
  await db.connect()
  try {
    await actions[name](
      db,
      rest.filter((arg) => arg !== '--confirm'),
      rest.includes('--confirm'),
    )
  } finally {
    await db.end()
  }
})
