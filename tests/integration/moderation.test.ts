import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { POST as sessionsRoute } from '@/app/api/admin/accounts/[id]/sessions/route'
import { POST as suspendRoute } from '@/app/api/admin/accounts/[id]/suspend/route'
import { POST as unblockRoute } from '@/app/api/admin/accounts/[id]/unblock/route'
import { POST as findRoute } from '@/app/api/admin/accounts/find/route'
import { POST as endOrbitRoute } from '@/app/api/admin/reports/[id]/end-orbit/route'
import { POST as excerptsRoute } from '@/app/api/admin/reports/[id]/excerpts/route'
import { POST as resolveRoute } from '@/app/api/admin/reports/[id]/resolve/route'
import { purgeResolvedReports } from '@/modules/orbits/moderation'
import { getDb } from '@/platform/db'
import { waitForMail } from '../support/mail'
import { linked, Member, people } from '../support/member'
import { inside, type Staffer } from '../support/staffer'

const db = getDb()
afterAll(() => db.$disconnect())

type Handler = (request: Request, context: { params: Promise<{ id: string }> }) => Promise<Response>
const at = (handler: Handler, id: string) => (request: Request) =>
  handler(request, { params: Promise.resolve({ id }) })
const call = (who: Member, handler: Handler, path: string, id: string, body: object) =>
  who.send(at(handler, id), path.replace('[id]', id), { body })

const reason = 'denúncia de assédio na fila'
const report = (who: Member, id: string, action: string, body: object = {}) =>
  call(
    who,
    { excerpts: excerptsRoute, resolve: resolveRoute, 'end-orbit': endOrbitRoute }[action]!,
    `/api/admin/reports/[id]/${action}`,
    id,
    { reason, ...body },
  )
const account = (who: Member, id: string, action: string, body: object = {}) =>
  call(
    who,
    { suspend: suspendRoute, sessions: sessionsRoute, unblock: unblockRoute }[action]!,
    `/api/admin/accounts/[id]/${action}`,
    id,
    { reason, ...body },
  )
const lastOf = (actorId: string) =>
  db.auditEntry.findFirst({ where: { actorId }, orderBy: { createdAt: 'desc' } })

let lia: Member, teo: Member, orbit: string, reportId: string, mod: Staffer, admin: Staffer

beforeAll(async () => {
  ;[lia, teo] = (await people(2)) as [Member, Member]
  orbit = await linked(lia, teo)
  reportId = (
    await db.report.create({
      data: {
        reporterId: lia.id,
        reportedId: teo.id,
        orbitId: orbit,
        reason: 'HARASSMENT',
        details: 'relato da Lia',
        excerpts: { create: [{ text: 'trecho ofensivo', sentAt: new Date() }] },
      },
    })
  ).id
  mod = await inside(['MODERATION'])
  admin = await inside(['ADMINISTRATION', 'OPERATIONS', 'EDITOR'])
}, 60_000)

describe('quem alcança a moderação', () => {
  it('só a Moderação: os outros papéis recebem 404, registrado', async () => {
    for (const action of ['excerpts', 'resolve', 'end-orbit'])
      expect((await report(admin, reportId, action)).status, action).toBe(404)
    expect((await account(admin, teo.id, 'suspend', { suspended: true })).status).toBe(404)
    expect(await lastOf(admin.id)).toMatchObject({ action: 'panel.denied', outcome: 'REFUSED' })
  })

  it('a Moderação só encontra quem está numa denúncia; a Administração, qualquer conta', async () => {
    const stranger = await Member.create()
    const find = (who: Member, email: string) =>
      who.send(findRoute, '/api/admin/accounts/find', { body: { email } })
    expect((await find(mod, teo.email)).data).toEqual({ id: teo.id })
    expect((await find(mod, stranger.email)).data.code).toBe('UNKNOWN_ACCOUNT')
    expect((await account(mod, stranger.id, 'sessions')).status).toBe(404)
    expect((await find(admin, stranger.email)).data).toEqual({ id: stranger.id })
    expect((await account(admin, stranger.id, 'sessions')).status).toBe(200)
    expect(await db.session.count({ where: { userId: stranger.id } })).toBe(0)
    expect(await lastOf(admin.id)).toMatchObject({
      action: 'account.logout',
      targetId: stranger.id,
      reason,
    })
  })
})

describe('denúncias', () => {
  it('ler trechos exige motivo, registra antes e não fica em cache', async () => {
    expect((await report(mod, reportId, 'excerpts', { reason: 'curto' })).status).toBe(400)
    expect((await report(mod, crypto.randomUUID(), 'excerpts')).status).toBe(404)
    expect((await report(mod, 'nao-e-uuid', 'excerpts')).status).toBe(404)
    const { status, data, headers } = await report(mod, reportId, 'excerpts')
    expect(status).toBe(200)
    expect(data.excerpts.map(({ text }: { text: string }) => text)).toEqual(['trecho ofensivo'])
    expect(headers.get('cache-control')).toContain('no-store')
    expect(await lastOf(mod.id)).toMatchObject({
      action: 'report.read',
      targetId: reportId,
      reason,
      outcome: 'DONE',
    })
  })

  it('encerrar a órbita é o fim comum, uma vez só, e fica registrado', async () => {
    expect((await report(mod, reportId, 'end-orbit')).status).toBe(200)
    expect(await db.orbit.findUnique({ where: { id: orbit } })).toMatchObject({ status: 'ENDED' })
    expect((await report(mod, reportId, 'end-orbit')).data.code).toBe('ORBIT_ALREADY_ENDED')
    expect(await lastOf(mod.id)).toMatchObject({
      action: 'orbit.end',
      targetId: orbit,
      detail: `report:${reportId}`,
    })
  })

  it('resolver grava a decisão uma vez só', async () => {
    const body = { resolution: 'ORBIT_ENDED' }
    expect((await report(mod, reportId, 'resolve', { resolution: 'OUTRA' })).status).toBe(400)
    expect((await report(mod, reportId, 'resolve', body)).status).toBe(200)
    expect((await report(mod, reportId, 'resolve', body)).data.code).toBe('ALREADY_RESOLVED')
    expect(await db.report.findUnique({ where: { id: reportId } })).toMatchObject({
      resolution: 'ORBIT_ENDED',
    })
    expect(await lastOf(mod.id)).toMatchObject({ action: 'report.resolve', detail: 'ORBIT_ENDED' })
  })

  it('a limpeza diária apaga a resolvida há mais de 180 dias e nunca a aberta', async () => {
    const old = new Date(Date.now() - 181 * 24 * 60 * 60 * 1000)
    const base = { reporterId: lia.id, reportedId: teo.id, reason: 'OTHER' as const }
    const [gone, kept] = await Promise.all([
      db.report.create({
        data: { ...base, createdAt: old, resolvedAt: old, resolution: 'NO_ACTION' },
      }),
      db.report.create({ data: { ...base, createdAt: old } }),
    ])
    await purgeResolvedReports()
    expect(await db.report.count({ where: { id: { in: [gone.id, kept.id] } } })).toBe(1)
    expect(await db.report.findUnique({ where: { id: kept.id } })).not.toBeNull()
  })
})

describe('contas', () => {
  it('suspender encerra sessões, fecha convites e recusa a entrada; reativar devolve', async () => {
    const [ana, bia] = (await people(2)) as [Member, Member]
    const shared = await linked(ana, bia)
    const pending = await ana.createOrbit()
    await ana.inviteOf(pending)
    await db.report.create({ data: { reporterId: bia.id, reportedId: ana.id, reason: 'OTHER' } })

    expect((await account(mod, ana.id, 'suspend', { suspended: true })).status).toBe(200)
    expect(await db.session.count({ where: { userId: ana.id } })).toBe(0)
    expect(await db.invite.count({ where: { orbitId: pending, closedAt: null } })).toBe(0)
    // A órbita com a outra pessoa continua igual: nada revela a suspensão.
    expect(await db.orbit.findUnique({ where: { id: shared } })).toMatchObject({ status: 'ACTIVE' })
    const refused = await ana.signIn()
    expect([refused.status, refused.data.code]).toEqual([403, 'ACCOUNT_SUSPENDED'])
    expect(await db.session.count({ where: { userId: ana.id } })).toBe(0)
    await waitForMail(ana.email, /foi suspensa/)
    expect((await account(mod, ana.id, 'suspend', { suspended: true })).data.code).toBe(
      'NOTHING_TO_CHANGE',
    )

    expect((await account(mod, ana.id, 'suspend', { suspended: false })).status).toBe(200)
    expect((await ana.signIn()).status).toBe(200)
    await waitForMail(ana.email, /voltou a funcionar/)
    expect(
      (
        await db.auditEntry.findMany({
          where: { actorId: mod.id, targetId: ana.id },
          orderBy: { createdAt: 'asc' },
        })
      ).map(({ action }) => action),
    ).toEqual(['account.suspend', 'account.reactivate'])
  })

  it('quem tem papel não é suspenso pela Moderação, e a recusa fica registrada', async () => {
    const other = await inside(['EDITOR'])
    await db.report.create({ data: { reporterId: lia.id, reportedId: other.id, reason: 'OTHER' } })
    const { status, data } = await account(mod, other.id, 'suspend', { suspended: true })
    expect([status, data.code]).toEqual([422, 'HAS_ROLE'])
    expect(await lastOf(mod.id)).toMatchObject({
      action: 'account.suspend',
      outcome: 'REFUSED',
      detail: 'hasRole',
    })
  })

  it('desfaz um bloqueio só no sentido pedido, e registra', async () => {
    await db.block.create({ data: { blockerId: lia.id, blockedId: teo.id } })
    expect((await account(mod, teo.id, 'unblock', { blockedId: lia.id })).data.code).toBe(
      'NOT_BLOCKED',
    )
    expect((await account(mod, lia.id, 'unblock', { blockedId: teo.id })).status).toBe(200)
    expect(await db.block.count({ where: { blockerId: lia.id } })).toBe(0)
    expect(await lastOf(mod.id)).toMatchObject({
      action: 'block.remove',
      targetId: lia.id,
      detail: teo.id,
    })
  })
})
