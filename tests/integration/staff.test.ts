import { readdirSync } from 'node:fs'
import { afterAll, describe, expect, it } from 'vitest'
import { GET as exportRoute } from '@/app/api/account/export/route'
import { POST as enterRoute } from '@/app/api/admin/enter/route'
import { POST as rolesRoute } from '@/app/api/admin/roles/route'
import { purgeOldAudit } from '@/modules/staff/audit'
import type { Role } from '@/modules/staff/rules'
import { getDb } from '@/platform/db'
import { Member } from '../support/member'
import { PASSWORD, totp } from '../support/person'

const db = getDb()
afterAll(() => db.$disconnect())

type Staffer = Member & { uri: string }
/** Conta com papéis e, se pedido, segundo fator ligado pelas rotas reais. */
async function staffer(roles: Role[], { twoFactor = true } = {}) {
  const person = (await Member.create()) as Staffer
  if (twoFactor) {
    const { data } = await person.auth('/two-factor/enable', { password: PASSWORD })
    await person.auth('/two-factor/verify-totp', { code: totp(data.totpURI) })
    person.uri = data.totpURI
  }
  await db.staffRole.createMany({ data: roles.map((role) => ({ userId: person.id, role })) })
  return person
}
const enter = (who: Member, code: string) =>
  who.send(enterRoute, '/api/admin/enter', { body: { code } })
const change = (who: Member, body: object) => who.send(rolesRoute, '/api/admin/roles', { body })
const entriesOf = (actorId: string) =>
  db.auditEntry.findMany({ where: { actorId }, orderBy: { createdAt: 'asc' } })
const reason = 'pedido registrado no atendimento'

describe('a porta do painel', () => {
  it('não existe para quem não tem papel, segundo fator ou sessão', async () => {
    const common = await staffer([])
    const noCode = await staffer(['ADMINISTRATION'], { twoFactor: false })
    const outsider = new Member()
    for (const who of [common, noCode, outsider]) {
      expect((await enter(who, '123456')).status).toBe(404)
      expect(
        (await change(who, { email: 'x@example.com', role: 'EDITOR', granted: true, reason }))
          .status,
      ).toBe(404)
    }
  })

  it('com papel, só abre com o código certo, e registra acertos e erros', async () => {
    const lia = await staffer(['ADMINISTRATION'])
    const target = await Member.create()
    const body = { email: target.email, role: 'EDITOR', granted: true, reason }
    expect((await change(lia, body)).status).toBe(404)
    expect((await enter(lia, '000000')).status).toBe(400)
    expect((await enter(lia, totp(lia.uri))).status).toBe(200)
    expect((await change(lia, body)).status).toBe(200)
    expect(
      (await entriesOf(lia.id)).map(({ action, outcome, detail }) => [action, outcome, detail]),
    ).toEqual([
      ['panel.enter', 'REFUSED', 'code'],
      ['panel.enter', 'DONE', null],
      ['role.grant', 'DONE', 'EDITOR'],
    ])
  })

  it('cinco códigos errados fecham a porta por 15 minutos, mesmo com o certo', async () => {
    const lia = await staffer(['OPERATIONS'])
    for (let i = 0; i < 5; i++) expect((await enter(lia, '000000')).status).toBe(400)
    expect((await enter(lia, totp(lia.uri))).status).toBe(429)
    expect((await entriesOf(lia.id)).at(-1)).toMatchObject({ outcome: 'REFUSED', detail: 'limit' })
  })

  it('a entrada vale 12 horas, só nesta sessão, e some ao sair', async () => {
    const lia = await staffer(['ADMINISTRATION'])
    const body = { email: (await Member.create()).email, role: 'EDITOR', granted: true, reason }
    await enter(lia, totp(lia.uri))
    const [entry] = await db.staffEntry.findMany({ where: { session: { userId: lia.id } } })
    await db.staffEntry.update({
      where: { sessionId: entry!.sessionId },
      data: { verifiedAt: new Date(Date.now() - 12 * 60 * 60 * 1000 - 1000) },
    })
    expect((await change(lia, body)).status).toBe(404)
    await enter(lia, totp(lia.uri))
    expect((await change(lia, body)).status).toBe(200)
    await db.session.delete({ where: { id: entry!.sessionId } })
    expect(await db.staffEntry.count({ where: { sessionId: entry!.sessionId } })).toBe(0)
  })
})

/** Toda rota em `/api/admin`, encontrada pelo código: uma rota nova entra na prova sozinha. */
const ADMIN_ROUTES = (readdirSync('src/app/api/admin', { recursive: true }) as string[])
  .filter((file) => file.replace(/\\/g, '/').endsWith('route.ts'))
  .map((file) => file.replace(/\\/g, '/'))

it('toda rota do painel responde 404 a quem não passou pela porta', async () => {
  expect(ADMIN_ROUTES.length).toBeGreaterThanOrEqual(2)
  const visitors = [
    new Member(),
    await staffer([]),
    await staffer(['ADMINISTRATION'], { twoFactor: false }),
    // Tem tudo, menos o código desta sessão.
    await staffer(['ADMINISTRATION']),
  ]
  for (const file of ADMIN_ROUTES) {
    const route = await import(`../../src/app/api/admin/${file}`)
    const path = `/api/admin/${file.replace(/\/?route\.ts$/, '')}`
    for (const method of ['GET', 'POST', 'PATCH', 'DELETE'].filter((name) => name in route))
      for (const who of visitors) {
        if (path === '/api/admin/enter' && who === visitors[3]) continue
        const { status } = await who.send(route[method], path, {
          method,
          body: method === 'GET' ? undefined : {},
        })
        expect(status, `${method} ${path}`).toBe(404)
      }
  }
}, 60_000)

describe('papéis', () => {
  it('só a Administração muda papéis; a tentativa de outro papel fica registrada', async () => {
    const teo = await staffer(['OPERATIONS', 'MODERATION', 'EDITOR'])
    await enter(teo, totp(teo.uri))
    const target = await Member.create()
    const response = await change(teo, {
      email: target.email,
      role: 'ADMINISTRATION',
      granted: true,
      reason,
    })
    expect(response.status).toBe(404)
    expect(await db.staffRole.count({ where: { userId: target.id } })).toBe(0)
    expect((await entriesOf(teo.id)).at(-1)).toMatchObject({
      action: 'panel.denied',
      outcome: 'REFUSED',
      detail: '/api/admin/roles',
    })
  })

  it('ninguém muda os próprios papéis, e e-mail sem conta é recusado; os dois ficam registrados', async () => {
    const lia = await staffer(['ADMINISTRATION'])
    await enter(lia, totp(lia.uri))
    const own = await change(lia, {
      email: lia.email,
      role: 'ADMINISTRATION',
      granted: false,
      reason,
    })
    expect(own).toMatchObject({ status: 422, data: { code: 'OWN_ROLE' } })
    const ghost = await change(lia, {
      email: 'ninguem@example.com',
      role: 'EDITOR',
      granted: true,
      reason,
    })
    expect(ghost).toMatchObject({ status: 422, data: { code: 'UNKNOWN_ACCOUNT' } })
    expect(await db.staffRole.count({ where: { userId: lia.id } })).toBe(1)
    expect(
      (await entriesOf(lia.id)).slice(-2).map(({ outcome, detail }) => [outcome, detail]),
    ).toEqual([
      ['REFUSED', 'ADMINISTRATION:self'],
      ['REFUSED', 'EDITOR:unknown'],
    ])
  })

  it('dar e tirar registram quem, o quê, sobre quem e o motivo', async () => {
    const lia = await staffer(['ADMINISTRATION'])
    const teo = await Member.create()
    await enter(lia, totp(lia.uri))
    for (const granted of [true, true, false])
      expect(
        (await change(lia, { email: teo.email, role: 'MODERATION', granted, reason })).status,
      ).toBe(200)
    expect(await db.staffRole.count({ where: { userId: teo.id } })).toBe(0)
    expect(
      (await entriesOf(lia.id))
        .slice(-3)
        .map(({ action, targetId, reason }) => [action, targetId, reason]),
    ).toEqual([
      ['role.grant', teo.id, reason],
      ['role.grant', teo.id, reason],
      ['role.revoke', teo.id, reason],
    ])
  })

  it('recusa pedido malformado', async () => {
    const lia = await staffer(['ADMINISTRATION'])
    await enter(lia, totp(lia.uri))
    for (const body of [
      { email: 'x@example.com', role: 'DONO', granted: true, reason },
      { email: 'x@example.com', role: 'EDITOR', granted: true, reason: 'curto' },
      { email: 'não é e-mail', role: 'EDITOR', granted: true, reason },
    ])
      expect((await change(lia, body)).status).toBe(400)
    expect(
      (
        await lia.send(rolesRoute, '/api/admin/roles', {
          body: { email: 'x@example.com', role: 'EDITOR', granted: true, reason },
          headers: { origin: 'https://malicioso.example' },
        })
      ).status,
    ).toBe(403)
  })
})

it('desligar o segundo fator tira todos os papéis e fecha a porta na hora', async () => {
  const lia = await staffer(['ADMINISTRATION', 'MODERATION'])
  expect((await enter(lia, totp(lia.uri))).status).toBe(200)
  expect((await lia.auth('/two-factor/disable', { password: PASSWORD })).status).toBe(200)
  expect(await db.staffRole.count({ where: { userId: lia.id } })).toBe(0)
  // Religado com outro aplicativo, continua sem papel.
  const { data } = await lia.auth('/two-factor/enable', { password: PASSWORD })
  await lia.auth('/two-factor/verify-totp', { code: totp(data.totpURI) })
  expect((await enter(lia, totp(data.totpURI))).status).toBe(404)
  expect(
    (await entriesOf(lia.id))
      .slice(-2)
      .map(({ action, detail, targetId }) => [action, detail, targetId]),
  ).toEqual([
    ['role.revoke', 'ADMINISTRATION:twoFactorOff', lia.id],
    ['role.revoke', 'MODERATION:twoFactorOff', lia.id],
  ])
})

describe('registro', () => {
  it('o banco recusa alterar, apagar e esvaziar o que tem menos de um ano', async () => {
    const lia = await staffer(['OPERATIONS'])
    await enter(lia, totp(lia.uri))
    const [entry] = await entriesOf(lia.id)
    await expect(
      db.auditEntry.update({ where: { id: entry!.id }, data: { reason: 'outro' } }),
    ).rejects.toThrow()
    await expect(db.auditEntry.delete({ where: { id: entry!.id } })).rejects.toThrow()
    await expect(db.$executeRaw`TRUNCATE audit_entry`).rejects.toThrow()
    await purgeOldAudit()
    expect(await db.auditEntry.count({ where: { id: entry!.id } })).toBe(1)
  })

  it('os papéis vão na exportação; o registro sobrevive à exclusão de quem agiu', async () => {
    const lia = await staffer(['MODERATION'])
    await enter(lia, totp(lia.uri))
    const exported = await lia.send(exportRoute, '/api/account/export', { method: 'GET' })
    expect(exported.data.staffRoles).toEqual([
      { role: 'MODERATION', createdAt: expect.any(String) },
    ])
    expect(JSON.stringify(exported.data)).not.toContain('panel.enter')
    await db.user.delete({ where: { id: lia.id } })
    expect(await db.staffRole.count({ where: { userId: lia.id } })).toBe(0)
    expect(await entriesOf(lia.id)).toHaveLength(1)
  })
})
