// Reserva do painel, para quando ele não abrir. Cada ação pede motivo e fica no registro, sem autor.
// Denúncias e trechos só se leem pelo painel, onde cada leitura tem motivo (ADR 0037).
//   npm run moderation -- unblock QUEM_BLOQUEOU BLOQUEADO "motivo"   só a pedido de quem bloqueou
//   npm run moderation -- logout E-MAIL "motivo"                     encerra todas as sessões
//   npm run moderation -- data-link E-MAIL "motivo"                  a pedido da própria pessoa, para quem
//                                                                   não consegue entrar: baixar ou excluir
// Só mostram o que fariam; com --confirm, fazem.
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import pg from 'pg'
import { run, setting } from './settings.mjs'

// Texto de outra pessoa não pode mandar comandos ao terminal.
const plain = (text) =>
  text.replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '')
const say = (line) => console.log(plain(line))

async function person(db, email) {
  if (!email) throw new Error('faltou o e-mail.')
  const { rows } = await db.query('SELECT id, name FROM "user" WHERE lower(email) = lower($1)', [
    email,
  ])
  if (!rows[0]) throw new Error('não há conta com um dos e-mails informados.')
  return rows[0]
}

function requireReason(reason) {
  if (!reason || reason.trim().length < 10 || reason.trim().length > 300)
    throw new Error('escreva o motivo entre aspas, com 10 a 300 caracteres.')
  return reason.trim()
}

const DRY = 'Nada mudou. Para fazer, repita com --confirm.'

/** A ação e o registro entram juntos ou nenhum. */
async function recorded(db, change, entry) {
  await db.query('BEGIN')
  try {
    await change()
    await db.query(
      `INSERT INTO audit_entry (id, actor_id, action, target_id, detail, reason, outcome)
       VALUES ($1, NULL, $2, $3, $4, $5, 'DONE')`,
      [randomUUID(), entry.action, entry.target, entry.detail, entry.reason],
    )
    await db.query('COMMIT')
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  }
}

async function unblock(db, [from, to, text], confirmed) {
  const reason = requireReason(text)
  const [blocker, blocked] = [await person(db, from), await person(db, to)]
  const pair = [blocker.id, blocked.id]
  const where = 'FROM block WHERE blocker_id = $1 AND blocked_id = $2'
  if (!(await db.query(`SELECT 1 ${where}`, pair)).rowCount)
    throw new Error('a primeira pessoa não bloqueou a segunda.')
  say(`${blocker.name} bloqueou ${blocked.name}.`)
  if (!confirmed) return console.log(DRY)
  await recorded(db, () => db.query(`DELETE ${where}`, pair), {
    action: 'block.remove',
    target: blocker.id,
    detail: blocked.id,
    reason,
  })
  console.log(
    'Desbloqueado e registrado. As duas podem voltar a se convidar; a órbita antiga não volta.',
  )
}

async function logout(db, [email, text], confirmed) {
  const reason = requireReason(text)
  const { id, name } = await person(db, email)
  const { rows } = await db.query('SELECT count(*)::int AS n FROM session WHERE user_id = $1', [id])
  say(`${name} tem ${rows[0].n} sessão(ões).`)
  if (!confirmed) return console.log(DRY)
  await recorded(db, () => db.query('DELETE FROM session WHERE user_id = $1', [id]), {
    action: 'account.logout',
    target: id,
    detail: String(rows[0].n),
    reason,
  })
  console.log('Sessões encerradas e registradas. Para impedir nova entrada, suspenda pelo painel.')
}

const LINK_HOURS = 48

/**
 * Para conta suspensa ou sem acesso (ADR 0047). O arquivo com os dados nunca passa por quem atende:
 * o link vai para a pessoa, que baixa ou exclui sozinha. O banco guarda só o hash do código.
 */
async function dataLink(db, [email, text], confirmed) {
  const reason = requireReason(text)
  const { id, name } = await person(db, email)
  say(`Criar um link de dados para ${name}, válido por ${LINK_HOURS} horas.`)
  if (!confirmed) return console.log(DRY)
  const token = randomBytes(32).toString('base64url')
  const stored = createHash('sha256').update(`data-link:${token}`).digest('base64url')
  await recorded(
    db,
    () =>
      db.query(
        `INSERT INTO verification (id, identifier, value, expires_at, created_at, updated_at)
         VALUES ($1, $2, $3, now() + make_interval(hours => $4), now(), now())`,
        [randomUUID(), stored, id, LINK_HOURS],
      ),
    { action: 'account.data-link', target: id, detail: null, reason },
  )
  const site = (process.env.BETA_APP_URL ?? 'https://orbitu-one.vercel.app').replace(/\/$/, '')
  console.log(
    'Envie só para o e-mail da conta. Não abra: o link mostra os dados privados da pessoa.',
  )
  console.log(`${site}/seus-dados#token=${token}`)
}

const actions = { unblock, logout, 'data-link': dataLink }

await run(async () => {
  const [name, ...rest] = process.argv.slice(2)
  if (!Object.hasOwn(actions, name ?? ''))
    throw new Error('use unblock, logout ou data-link. Denúncias se leem pelo painel.')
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
