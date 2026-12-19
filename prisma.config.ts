import { existsSync } from 'node:fs'
import { defineConfig } from 'prisma/config'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

const url = process.env.DATABASE_URL_UNPOOLED ?? ''

// Estes comandos criam, comparam e podem apagar o banco. Em outro servidor, só `migrate deploy`.
const LOCAL_ONLY = /^(dev|reset|push|execute)$/
const isLocal = !url || ['localhost', '127.0.0.1'].includes(new URL(url).hostname)
if (!isLocal && process.argv.some((arg) => LOCAL_ONLY.test(arg)))
  throw new Error('DATABASE_URL_UNPOOLED não é o banco local. Este comando só roda nele.')

// Migrations usam a conexão direta. O generate não acessa o banco e roda sem a variável.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url },
})
