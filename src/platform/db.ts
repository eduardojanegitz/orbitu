import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'
import { readEnv } from './env'

// Em desenvolvimento, o recarregamento do Next recriaria o pool a cada mudança.
const globalForDb = globalThis as { db?: PrismaClient }

/** Cria a conexão no primeiro uso, para o build não depender do banco. */
export function getDb(): PrismaClient {
  globalForDb.db ??= new PrismaClient({
    // Espera por conexão igual à do pool, para o Neon acordar sem derrubar a primeira transação.
    transactionOptions: { maxWait: 5000 },
    adapter: new PrismaPg({
      connectionString: readEnv().DATABASE_URL,
      connectionTimeoutMillis: 5000,
    }),
  })
  return globalForDb.db
}
