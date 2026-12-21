import { readdirSync, readFileSync } from 'node:fs'
import { afterAll, describe, expect, it } from 'vitest'
import { can, PERMISSIONS, ROLES, type Permission, type Role } from '@/modules/staff/rules'
import { getDb } from '@/platform/db'
import { inside } from '../support/staffer'

/** Prova da Fase 05 (ADR 0041): cada papel contra cada rota do painel, lidas do próprio código. */
const db = getDb()
afterAll(() => db.$disconnect())

const ROUTES = (readdirSync('src/app/api/admin', { recursive: true }) as string[])
  .map((file) => file.replace(/\\/g, '/'))
  .filter((file) => file.endsWith('route.ts'))
  .map((file) => {
    const source = readFileSync(`src/app/api/admin/${file}`, 'utf8')
    return {
      file,
      path: `/api/admin/${file.replace(/\/?route\.ts$/, '')}`,
      permission: source.match(/staffRoute\(\s*'(\w+)'/)?.[1] as Permission | undefined,
    }
  })

describe('rotas do painel', () => {
  it('toda rota, menos a porta, passa por staffRoute com uma permissão que existe', () => {
    expect(ROUTES.length).toBeGreaterThanOrEqual(17)
    for (const { path, permission } of ROUTES) {
      if (path === '/api/admin/enter') continue
      expect(permission, path).toBeDefined()
      expect(Object.keys(PERMISSIONS), path).toContain(permission)
    }
  })

  it('cada papel: sem a permissão, 404 e recusa registrada; com ela, nenhuma recusa', async () => {
    const staff = Object.fromEntries(
      await Promise.all(ROLES.map(async (role) => [role, await inside([role])] as const)),
    ) as Record<Role, Awaited<ReturnType<typeof inside>>>
    let refused = 0
    for (const { file, path, permission } of ROUTES) {
      if (!permission) continue
      const route = await import(`../../src/app/api/admin/${file}`)
      // Um id que não existe: quem pode recebe 400 ou 404 comum, sem efeito nenhum.
      const params = Promise.resolve({ id: crypto.randomUUID() })
      const concrete = path.replace('[id]', crypto.randomUUID())
      for (const role of ROLES) {
        const who = staff[role]
        const denied = () =>
          db.auditEntry.count({
            where: { actorId: who.id, action: 'panel.denied', detail: concrete },
          })
        for (const method of ['GET', 'POST'].filter((name) => name in route)) {
          const reply = await who.send((request) => route[method](request, { params }), concrete, {
            method,
            body: method === 'GET' ? undefined : {},
          })
          const allowed = can([role], permission)
          if (!allowed) {
            expect(reply.status, `${role} ${method} ${path}`).toBe(404)
            refused++
          }
          expect(await denied(), `${role} ${method} ${path}`).toBe(allowed ? 0 : 1)
        }
      }
    }
    expect(refused).toBeGreaterThan(20)
  }, 120_000)
})
