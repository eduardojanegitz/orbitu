// Cópia de segurança do banco publicado, criptografada nesta máquina. Requer Docker.
//   npm run backup            cria uma cópia e apaga as de mais de 14 dias
//   npm run backup:verify     restaura a mais recente em um banco descartável e conta as linhas
//   npm run backup:restore    restaura a mais recente em RESTORE_DATABASE_URL, que precisa estar vazio
//   npm run backup:daily      a rotina: abre o Docker, cria a cópia e, uma vez por semana, confere
//   npm run backup:schedule   mostra a tarefa diária do Windows; com -- --confirm, cria ou atualiza
// Copiar e conferir anotam a data no banco publicado, para o painel avisar quando atrasar (ADR 0045).
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'
import { spawn } from 'node:child_process'
import {
  appendFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { run, setting } from './settings.mjs'

const IMAGE = 'postgres:17-alpine'
const MAGIC = Buffer.from('ORBITU01')
// Prazo prometido na página de privacidade (ADR 0011).
const KEEP_DAYS = 14
const VERIFY_EVERY_DAYS = 7
const DAY = 24 * 60 * 60 * 1000
const NAME = /^orbitu-[\dT-]+Z\.backup$/

function docker(args, { input, env } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn('docker', args, { env: { ...process.env, ...env }, windowsHide: true })
    const [out, err] = [[], []]
    child.stdout.on('data', (chunk) => out.push(chunk))
    child.stderr.on('data', (chunk) => err.push(chunk))
    child.on('error', () => reject(new Error('o Docker não está disponível.')))
    child.on('close', (code) =>
      code === 0 ? resolve(Buffer.concat(out)) : reject(new Error(Buffer.concat(err).toString())),
    )
    child.stdin.on('error', () => {})
    child.stdin.end(input)
  })
}

/** Roda um programa do PostgreSQL contra `url`, que vai por variável e não aparece entre os processos. */
function client(url, command, input) {
  const target = new URL(url)
  const local = ['localhost', '127.0.0.1'].includes(target.hostname)
  if (local && process.platform !== 'linux') target.hostname = 'host.docker.internal'
  const network = local && process.platform === 'linux' ? ['--network', 'host'] : []
  return docker(['run', '--rm', '-i', ...network, '-e', 'TARGET', IMAGE, 'sh', '-c', command], {
    input,
    env: { TARGET: target.href },
  })
}

const keyFrom = (salt) => {
  const passphrase = setting('BACKUP_PASSPHRASE')
  if (passphrase.length < 24) throw new Error('BACKUP_PASSPHRASE precisa de 24 caracteres ou mais.')
  return scryptSync(passphrase, salt, 32, { N: 2 ** 16, maxmem: 2 ** 27 })
}

function encrypt(data) {
  const [salt, iv] = [randomBytes(16), randomBytes(12)]
  const cipher = createCipheriv('aes-256-gcm', keyFrom(salt), iv).setAAD(MAGIC)
  const body = Buffer.concat([cipher.update(data), cipher.final()])
  return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), body])
}

function decrypt(file) {
  if (!file.subarray(0, 8).equals(MAGIC)) throw new Error('o arquivo não é uma cópia do Orbitu.')
  const decipher = createDecipheriv(
    'aes-256-gcm',
    keyFrom(file.subarray(8, 24)),
    file.subarray(24, 36),
  )
  decipher.setAAD(MAGIC).setAuthTag(file.subarray(36, 52))
  try {
    return Buffer.concat([decipher.update(file.subarray(52)), decipher.final()])
  } catch {
    throw new Error('a senha está errada ou o arquivo foi alterado.')
  }
}

const copies = (dir) =>
  readdirSync(dir)
    .filter((name) => NAME.test(name))
    .sort()

/** A cópia já existe quando isto roda: não conseguir anotar é aviso, não falha. */
async function mark(column) {
  try {
    await query(
      `INSERT INTO backup_mark (id, ${column}) VALUES (1, now())
       ON CONFLICT (id) DO UPDATE SET ${column} = excluded.${column}`,
    )
  } catch (error) {
    const old = error.code === '42P01'
    console.log(
      `Aviso: o painel não soube desta cópia${old ? '. Aplique as migrations no banco' : ''}.`,
    )
  }
}

async function query(sql) {
  const db = new pg.Client({
    connectionString: setting('BETA_DATABASE_URL_DIRECT'),
    connectionTimeoutMillis: 30_000,
  })
  try {
    await db.connect()
    return (await db.query(sql)).rows
  } finally {
    await db.end().catch(() => {})
  }
}

async function create() {
  const dir = setting('BACKUP_DIR')
  const url = setting('BETA_DATABASE_URL_DIRECT')
  mkdirSync(dir, { recursive: true })
  const dump = await client(url, 'pg_dump --format=custom --no-owner --no-acl "$TARGET"')
  const name = `orbitu-${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}Z.backup`
  // Só ganha o nome final depois de completo.
  writeFileSync(join(dir, `${name}.parcial`), encrypt(dump), { mode: 0o600 })
  renameSync(join(dir, `${name}.parcial`), join(dir, name))
  // As velhas só saem depois que a nova existe.
  const limit = Date.now() - KEEP_DAYS * DAY
  const old = copies(dir).filter(
    (each) => each !== name && statSync(join(dir, each)).mtimeMs < limit,
  )
  for (const each of old) rmSync(join(dir, each))
  console.log(`Cópia criada: ${name}. Antigas apagadas: ${old.length}.`)
  await mark('created_at')
}

function newest() {
  const dir = setting('BACKUP_DIR')
  const name = copies(dir).at(-1)
  if (!name) throw new Error('nenhuma cópia encontrada em BACKUP_DIR.')
  console.log(`Usando ${name}.`)
  return decrypt(readFileSync(join(dir, name)))
}

const RESTORE = 'pg_restore --exit-on-error --single-transaction --no-owner --no-acl'
const TABLES = `SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'`
const ROWS = `SELECT table_name || ' ' || (xpath('/row/n/text()', query_to_xml(format(
  'SELECT count(*) AS n FROM %I.%I', table_schema, table_name), false, true, '')))[1]
  FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1`

/** Banco descartável, em memória e sem rede: os dados somem com ele. */
async function verify() {
  const dump = newest()
  const name = `orbitu-verify-${randomBytes(4).toString('hex')}`
  const inside = (command, input) => docker(['exec', '-i', name, 'sh', '-c', command], { input })
  await docker(
    `run --rm -d --name ${name} --network none --tmpfs /var/lib/postgresql/data -e POSTGRES_HOST_AUTH_METHOD=trust ${IMAGE}`.split(
      ' ',
    ),
  )
  try {
    // O primeiro início é só de preparo; a conexão por TCP só responde no definitivo.
    await inside('until pg_isready -q -h 127.0.0.1 -U postgres; do sleep 0.3; done')
    await inside(`${RESTORE} -U postgres -d postgres`, dump)
    const rows = await inside('psql -U postgres -At', ROWS)
    console.log(`Restauração conferida. Linhas por tabela:\n${rows.toString().trim()}`)
    await mark('verified_at')
  } finally {
    await docker(['rm', '-f', name])
  }
}

/**
 * O que não pode voltar: sessão encerrada depois da cópia, com os avisos no aparelho dela, e link de
 * confirmação ou de senha já usado. Todos entram de novo.
 */
const CLOSE_ACCESS = 'DELETE FROM session; DELETE FROM verification;'

async function restore() {
  const url = setting('RESTORE_DATABASE_URL')
  const tables = Number(await client(url, 'psql "$TARGET" -At', TABLES))
  if (tables) throw new Error('RESTORE_DATABASE_URL já tem tabelas. Use um banco vazio.')
  await client(url, `${RESTORE} -d "$TARGET"`, newest())
  await client(url, 'psql "$TARGET" -v ON_ERROR_STOP=1 -q', CLOSE_ACCESS)
  console.log('Cópia restaurada, com todas as sessões encerradas. Siga o guia: docs/operacao.md.')
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** Ao ligar o computador, o Docker pode ainda não ter aberto. */
async function openDocker() {
  const ready = () =>
    docker(['info']).then(
      () => true,
      () => false,
    )
  if (await ready()) return
  if (process.platform === 'win32') await docker(['desktop', 'start', '--detach']).catch(() => {})
  for (let tries = 0; tries < 36; tries++) {
    await pause(5000)
    if (await ready()) return
  }
  throw new Error('o Docker não abriu em 3 minutos.')
}

/** Deixa uma linha em BACKUP_DIR, porque ninguém vê a tela da tarefa. Nunca com endereço ou dado. */
async function daily() {
  const dir = setting('BACKUP_DIR')
  mkdirSync(dir, { recursive: true })
  const note = (text) =>
    appendFileSync(join(dir, 'orbitu-rotina.log'), `${new Date().toISOString()} ${text}\n`)
  try {
    await openDocker()
    await create()
    // Sem a tabela ainda, confere sempre.
    const [last] = await query('SELECT verified_at FROM backup_mark').catch(() => [])
    const due = !last?.verified_at || Date.now() - last.verified_at > VERIFY_EVERY_DAYS * DAY
    if (due) await verify()
    note(due ? 'cópia criada e conferida' : 'cópia criada')
  } catch (error) {
    note('falhou. Rode npm run backup:daily para ver o motivo')
    throw error
  }
}

const TASK = 'Orbitu - cópia diária'

/** Só para esta conta do Windows, sem privilégio. Perdeu a hora, roda quando o computador ligar. */
async function schedule() {
  if (process.platform !== 'win32') throw new Error('a tarefa diária é só para Windows.')
  // Sem isto, a tarefa falharia todo dia sem ninguém ver.
  for (const name of ['BACKUP_DIR', 'BETA_DATABASE_URL_DIRECT']) setting(name)
  keyFrom(Buffer.alloc(16))
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
  const confirmed = process.argv.includes('--confirm')
  const script = `
    $ErrorActionPreference = 'Stop'
    [Console]::OutputEncoding = [Text.Encoding]::UTF8
    $inner = "& '" + $env:ORBITU_NODE.Replace("'", "''") + "' scripts/ops/backup.mjs daily; exit \`$LASTEXITCODE"
    $code = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($inner))
    $action = New-ScheduledTaskAction -Execute 'powershell.exe' -WorkingDirectory $env:ORBITU_ROOT -Argument "-NoProfile -NonInteractive -WindowStyle Hidden -EncodedCommand $code"
    $trigger = New-ScheduledTaskTrigger -Daily -At '12:30'
    $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -RunOnlyIfNetworkAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 30) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 20)
    $task = New-ScheduledTask -Action $action -Trigger $trigger -Settings $settings
    if ($env:ORBITU_CONFIRM) { Register-ScheduledTask -TaskName $env:ORBITU_TASK -InputObject $task -Force | Out-Null }`
  await powershell(script, {
    ORBITU_NODE: process.execPath,
    ORBITU_ROOT: root,
    ORBITU_TASK: TASK,
    ORBITU_CONFIRM: confirmed ? '1' : '',
  })
  console.log(`Tarefa "${TASK}": todo dia às 12h30, ou quando o computador ligar, nesta pasta:`)
  console.log(root)
  console.log(
    confirmed
      ? 'Criada. Para testar agora: npm run backup:daily. Para tirar: Agendador de Tarefas do Windows.'
      : 'Nada mudou. Para criar, rode npm run backup:schedule -- --confirm',
  )
}

function powershell(script, env) {
  const code = Buffer.from(script, 'utf16le').toString('base64')
  return new Promise((resolve, reject) => {
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', code],
      { env: { ...process.env, ...env }, windowsHide: true, stdio: 'ignore' },
    )
    child.on('error', () => reject(new Error('o PowerShell não está disponível.')))
    child.on('close', (status) =>
      status === 0 ? resolve() : reject(new Error('o Windows recusou a tarefa.')),
    )
  })
}

const actions = { create, verify, restore, daily, schedule }
const action = actions[process.argv[2] ?? 'create']
await run(
  action ?? (() => Promise.reject(new Error('use create, verify, restore, daily ou schedule.'))),
)
