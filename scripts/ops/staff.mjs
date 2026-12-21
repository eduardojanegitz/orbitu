// Papéis do painel pelo terminal: só para criar o primeiro administrador ou recuperar o acesso.
// Fora disso, use a tela de papéis, que exige uma segunda pessoa. Cada mudança fica no registro.
//   npm run staff -- list
//   npm run staff -- grant E-MAIL PAPEL "motivo"     PAPEL: OPERATIONS, EDITOR, MODERATION, ADMINISTRATION
//   npm run staff -- revoke E-MAIL PAPEL "motivo"
//   npm run staff -- password-link E-MAIL "motivo"  link de "Criar senha nova", só para quem tem papel
// As duas últimas só mostram o que fariam; com --confirm, fazem.
import { createHash, randomInt, randomUUID } from 'node:crypto'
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

const LINK_MINUTES = 60
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

/**
 * O site entra só com Google e não envia e-mail, mas o painel pede senha. Este link faz o papel do
 * e-mail de "Criar senha nova": aparece só neste terminal, vale uma hora e uma vez, e só para quem
 * já tem papel. O código é guardado como o Better Auth guarda (`storeIdentifier: 'hashed'`).
 */
async function passwordLink(db, [email, reason], confirmed) {
  if (!email) throw new Error('informe o e-mail.')
  if (!reason || reason.trim().length < 10)
    throw new Error('escreva o motivo, com pelo menos 10 letras.')
  const { rows } = await db.query(
    `SELECT u.id, u.name FROM "user" u
     WHERE lower(u.email) = lower($1) AND EXISTS (SELECT 1 FROM staff_role r WHERE r.user_id = u.id)`,
    [email],
  )
  if (!rows[0]) throw new Error('não há conta com papel e esse e-mail.')
  const { id, name } = rows[0]
  console.log(plain(`Criar um link de senha para ${name}, válido por ${LINK_MINUTES} minutos.`))
  if (!confirmed) return console.log('Nada mudou. Para fazer, repita com --confirm.')
  const token = Array.from({ length: 24 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')
  const stored = createHash('sha256').update(`reset-password:${token}`).digest('base64url')
  await db.query('BEGIN')
  try {
    await db.query(
      `INSERT INTO verification (id, identifier, value, expires_at, created_at, updated_at)
       VALUES ($1, $2, $3, now() + make_interval(mins => $4), now(), now())`,
      [randomUUID(), stored, id, LINK_MINUTES],
    )
    await db.query(
      `INSERT INTO audit_entry (id, actor_id, action, target_id, detail, reason, outcome)
       VALUES ($1, NULL, 'account.password-link', $2, NULL, $3, 'DONE')`,
      [randomUUID(), id, reason.trim()],
    )
    await db.query('COMMIT')
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  }
  const site = (process.env.BETA_APP_URL ?? 'https://orbitu-one.vercel.app').replace(/\/$/, '')
  console.log('Abra no navegador em que você vai criar a senha. Não mande este link a ninguém:')
  console.log(`${site}/redefinir-senha#token=${token}`)
  console.log('Criar a senha encerra as sessões abertas da conta: entre de novo depois.')
}

const actions = {
  list,
  grant: (db, args, confirmed) => change(db, true, args, confirmed),
  revoke: (db, args, confirmed) => change(db, false, args, confirmed),
  'password-link': passwordLink,
}

await run(async () => {
  const [name, ...rest] = process.argv.slice(2)
  if (!Object.hasOwn(actions, name ?? ''))
    throw new Error('use list, grant, revoke ou password-link.')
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
