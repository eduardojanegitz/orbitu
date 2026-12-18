import { execSync } from 'node:child_process'
import { connect, createServer, type AddressInfo, type Socket } from 'node:net'
import { existsSync } from 'node:fs'
import { Client } from 'pg'
import type { TestProject } from 'vitest/node'
import { testEnv } from '../support/test-env'

const FILE = '.env.neon'
const ONE_WAY_MS = 12

/** Repassa a conexão ao banco local com atraso nos dois sentidos, como uma rede distante. */
async function slowLocalDatabase() {
  const target = new URL(testEnv.DATABASE_URL)
  const relay = (from: Socket, to: Socket) => {
    from.on('data', (data) => setTimeout(() => to.writable && to.write(data), ONE_WAY_MS))
    from.on('close', () => setTimeout(() => to.destroy(), ONE_WAY_MS))
    from.on('error', () => to.destroy())
  }
  const server = createServer((client) => {
    const upstream = connect(Number(target.port), target.hostname)
    client.setNoDelay(true)
    upstream.setNoDelay(true)
    relay(client, upstream)
    relay(upstream, client)
  })
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  const slow = new URL(target)
  slow.port = String((server.address() as AddressInfo).port)
  return { pooled: slow.href, direct: target.href, stop: () => void server.close() }
}

function neonDatabase() {
  if (!existsSync(FILE)) throw new Error(`Falta o arquivo ${FILE}. O passo a passo está no README.`)
  process.loadEnvFile(FILE)
  const { NEON_TEST_POOLED: pooled, NEON_TEST_DIRECT: direct } = process.env
  // As mensagens nunca mostram o endereço, que leva a senha.
  if (!pooled || !direct)
    throw new Error(`Preencha NEON_TEST_POOLED e NEON_TEST_DIRECT em ${FILE}.`)
  const [a, b] = [new URL(pooled).hostname, new URL(direct).hostname]
  if (!a.endsWith('.neon.tech') || !b.endsWith('.neon.tech'))
    throw new Error('Os dois endereços precisam ser do Neon.')
  if (!a.includes('-pooler') || b.includes('-pooler'))
    throw new Error('NEON_TEST_POOLED é o endereço com -pooler; NEON_TEST_DIRECT, o sem.')
  return { pooled, direct, stop: () => {} }
}

/** Esta prova grava contas e votos fictícios: recusa qualquer banco que tenha outra coisa. */
async function refuseRealDatabase(url: string) {
  const db = new Client({ connectionString: url })
  await db.connect()
  try {
    const { rows } = await db.query(`SELECT to_regclass('public."user"') IS NOT NULL AS ready`)
    if (!rows[0].ready) return
    const real = await db.query(`SELECT 1 FROM "user" WHERE email NOT LIKE '%@example.com' LIMIT 1`)
    if (real.rowCount) throw new Error('Este banco tem contas reais. Use um projeto só de testes.')
  } finally {
    await db.end()
  }
}

export default async function setup({ config }: TestProject) {
  const rehearsal = config.mode === 'rehearsal' || process.argv.includes('rehearsal')
  const { pooled, direct, stop } = rehearsal ? await slowLocalDatabase() : neonDatabase()
  if (!rehearsal) await refuseRealDatabase(direct)
  // Os processos dos testes herdam estas variáveis.
  process.env.NEON_TEST_POOLED = pooled
  process.env.NEON_TEST_DIRECT = direct
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, ...testEnv, DATABASE_URL: pooled, DATABASE_URL_UNPOOLED: direct },
    stdio: 'pipe',
  })
  return stop
}
