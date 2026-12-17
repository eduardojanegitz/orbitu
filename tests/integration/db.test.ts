import { existsSync } from 'node:fs'
import { afterAll, expect, it } from 'vitest'
import { GET } from '@/app/api/health/route'
import { getDb } from '@/platform/db'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')
afterAll(() => getDb().$disconnect())

it('usa PostgreSQL 17', async () => {
  const [row] = await getDb().$queryRaw<{ server_version: string }[]>`SHOW server_version`
  expect(row!.server_version).toMatch(/^17\./)
})

it('desfaz tudo quando uma transação falha', async () => {
  const db = getDb()
  await expect(
    db.$transaction(async (tx) => {
      await tx.$executeRaw`CREATE TABLE should_not_exist (id int)`
      throw new Error('falha proposital')
    }),
  ).rejects.toThrow('falha proposital')
  const [row] = await db.$queryRaw<{ found: boolean }[]>`
    SELECT to_regclass('should_not_exist') IS NOT NULL AS found`
  expect(row!.found).toBe(false)
})

it('a rota de saúde responde sem cache compartilhado', async () => {
  const response = await GET()
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
})
