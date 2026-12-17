import { existsSync } from 'node:fs'
import { defineConfig } from 'prisma/config'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

// Migrations usam a conexão direta. O generate não acessa o banco e roda sem a variável.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL_UNPOOLED ?? '' },
})
