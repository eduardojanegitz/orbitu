// Cópia de segurança do banco publicado, criptografada nesta máquina. Requer Docker.
//   npm run backup            cria uma cópia e apaga as de mais de 14 dias
//   npm run backup:verify     restaura a mais recente em um banco descartável e conta as linhas
//   npm run backup:restore    restaura a mais recente em RESTORE_DATABASE_URL, que precisa estar vazio
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'
import { spawn } from 'node:child_process'
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { run, setting } from './settings.mjs'

const IMAGE = 'postgres:17-alpine'
const MAGIC = Buffer.from('ORBITU01')
// Prazo prometido na página de privacidade (ADR 0011).
const KEEP_DAYS = 14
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
  const limit = Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000
  const old = copies(dir).filter(
    (each) => each !== name && statSync(join(dir, each)).mtimeMs < limit,
  )
  for (const each of old) rmSync(join(dir, each))
  console.log(`Cópia criada: ${name}. Antigas apagadas: ${old.length}.`)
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
  } finally {
    await docker(['rm', '-f', name])
  }
}

async function restore() {
  const url = setting('RESTORE_DATABASE_URL')
  const tables = Number(await client(url, 'psql "$TARGET" -At', TABLES))
  if (tables) throw new Error('RESTORE_DATABASE_URL já tem tabelas. Use um banco vazio.')
  await client(url, `${RESTORE} -d "$TARGET"`, newest())
  console.log('Cópia restaurada.')
}

const actions = { create, verify, restore }
const action = actions[process.argv[2] ?? 'create']
await run(action ?? (() => Promise.reject(new Error('use create, verify ou restore.'))))
