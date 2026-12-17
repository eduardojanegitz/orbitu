import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'
import { readEnv } from './env'

// Em desenvolvimento, o recarregamento do Next recriaria o pool a cada mudança.
const globalForDb = globalThis as { db?: PrismaClient }

/** Cria a conexão no primeiro uso, para o build não depender do banco. */
export function getDb(): PrismaClient {
  globalForDb.db ??= new PrismaClient({
    adapter: new PrismaPg({
      connectionString: readEnv().DATABASE_URL,
      connectionTimeoutMillis: 5000,
    }),
  })
  return globalForDb.db
}
