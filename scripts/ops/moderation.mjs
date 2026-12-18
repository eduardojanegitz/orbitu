// Atendimento manual do teste fechado. Mostra dados pessoais: não copie a saída para outro lugar.
//   npm run moderation -- reports                                 denúncias, da mais nova à mais antiga
//   npm run moderation -- unblock QUEM_BLOQUEOU BLOQUEADO         só a pedido de quem bloqueou
//   npm run moderation -- logout E-MAIL                           encerra todas as sessões da pessoa
// As duas últimas só mostram o que fariam; com --confirm, fazem.
import pg from 'pg'
import { run, setting } from './settings.mjs'

const REASONS = {
  HARASSMENT: 'Assédio ou ameaça',
  CONTENT: 'Conteúdo impróprio',
  IMPERSONATION: 'Alguém se passando por outra pessoa',
  OTHER: 'Outro motivo',
}
const when = (date) =>
  date.toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short',
  })
// Texto de outra pessoa não pode mandar comandos ao terminal.
const plain = (text) =>
  text.replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '')
const say = (line) => console.log(plain(line))

async function reports(db) {
  const { rows } = await db.query(`
    SELECT r.id, r.created_at, r.reason, r.details, o.status,
      coalesce(a.name || ' <' || a.email || '>', 'conta excluída') AS reporter,
      coalesce(b.name || ' <' || b.email || '>',
        r.reported_name || ' <' || r.reported_email || '>, conta excluída') AS reported,
      (SELECT json_agg(json_build_object('text', e.text, 'at', e.sent_at) ORDER BY e.sent_at)
        FROM report_excerpt e WHERE e.report_id = r.id) AS excerpts
    FROM report r LEFT JOIN "user" a ON a.id = r.reporter_id
      LEFT JOIN "user" b ON b.id = r.reported_id LEFT JOIN orbit o ON o.id = r.orbit_id
    ORDER BY r.created_at DESC`)
  for (const row of rows) {
    say(`\n${when(row.created_at)}  ${REASONS[row.reason]}  (${row.id})`)
    say(`  De: ${row.reporter}`)
    say(`  Sobre: ${row.reported}`)
    say(`  Órbita: ${row.status === 'ENDED' ? 'encerrada' : row.status ? 'ativa' : 'já apagada'}`)
    if (row.details) say(`  Relato: ${row.details}`)
    for (const { text, at } of row.excerpts ?? []) say(`  ${when(new Date(at))}: ${text}`)
  }
  console.log(`\n${rows.length} denúncia(s).`)
}

async function person(db, email) {
  if (!email) throw new Error('faltou o e-mail.')
  const { rows } = await db.query('SELECT id, name FROM "user" WHERE lower(email) = lower($1)', [
    email,
  ])
  if (!rows[0]) throw new Error('não há conta com um dos e-mails informados.')
  return rows[0]
}

const DRY = 'Nada mudou. Para fazer, repita com --confirm.'

async function unblock(db, [from, to], confirmed) {
  const [blocker, blocked] = [await person(db, from), await person(db, to)]
  const pair = [blocker.id, blocked.id]
  const where = 'FROM block WHERE blocker_id = $1 AND blocked_id = $2'
  if (!(await db.query(`SELECT 1 ${where}`, pair)).rowCount)
    throw new Error('a primeira pessoa não bloqueou a segunda.')
  say(`${blocker.name} bloqueou ${blocked.name}.`)
  if (!confirmed) return console.log(DRY)
  await db.query(`DELETE ${where}`, pair)
  console.log('Desbloqueado. As duas podem voltar a se convidar; a órbita antiga não volta.')
}

async function logout(db, [email], confirmed) {
  const { id, name } = await person(db, email)
  const { rows } = await db.query('SELECT count(*)::int AS n FROM session WHERE user_id = $1', [id])
  say(`${name} tem ${rows[0].n} sessão(ões).`)
  if (!confirmed) return console.log(DRY)
  await db.query('DELETE FROM session WHERE user_id = $1', [id])
  console.log(
    'Sessões encerradas. Para impedir nova entrada, tire o e-mail da lista de teste do Google.',
  )
}

const actions = { reports, unblock, logout }

await run(async () => {
  const [name, ...rest] = process.argv.slice(2)
  if (!Object.hasOwn(actions, name ?? '')) throw new Error('use reports, unblock ou logout.')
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
