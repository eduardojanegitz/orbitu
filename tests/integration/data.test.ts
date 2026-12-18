import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { POST as deleteRoute } from '@/app/api/account/delete/route'
import { GET as exportRoute } from '@/app/api/account/export/route'
import { GET as cleanupRoute } from '@/app/api/cron/cleanup/route'
import { findCurrentUser, type CurrentUser } from '@/modules/identity/current-user'
import { deleteAccount } from '@/modules/identity/deletion'
import { getDb } from '@/platform/db'
import { waitForMail } from '../support/mail'
import { linked, Member, people } from '../support/member'
import { PASSWORD } from '../support/person'
import { testEnv } from '../support/test-env'

const db = getDb()
const DAY = 24 * 60 * 60 * 1000
const daysAgo = (days: number) => new Date(Date.now() - days * DAY)

const exportOf = async (who: Member) => {
  const { status, text, headers } = await who.send(exportRoute, '/api/account/export', {
    method: 'GET',
  })
  return { status, text, headers, data: status === 200 ? JSON.parse(text) : undefined }
}
const remove = (who: Member, body: object = { password: PASSWORD }) =>
  who.send(deleteRoute, '/api/account/delete', { body })

afterAll(() => db.$disconnect())

describe('exportação', () => {
  let lia: Member, teo: Member, orbit: string
  beforeAll(async () => {
    ;[lia, teo] = (await people(2)) as [Member, Member]
    orbit = await linked(lia, teo)
    // Teo denuncia e bloqueia Lia: nada disso pode chegar ao arquivo dela.
    const body = { reason: 'HARASSMENT', details: 'relato que só o Teo escreveu' }
    expect((await teo.orbit(orbit, 'report', { body })).status).toBe(200)
    expect((await teo.orbit(orbit, 'block')).status).toBe(200)
  }, 30_000)

  it('é um arquivo para baixar, que não fica em cache', async () => {
    const { status, headers } = await exportOf(lia)
    expect(status).toBe(200)
    expect(headers.get('content-disposition')).toMatch(/^attachment; filename="orbitu-meus-dados-/)
    expect(headers.get('cache-control')).toBe('private, no-store')
  })

  it('traz a conta e a órbita encerrada, sem nada que a outra pessoa fez', async () => {
    const { data, text } = await exportOf(lia)
    expect(data.account).toMatchObject({
      email: lia.email,
      signInMethods: [{ method: 'password' }],
    })
    expect(data.orbits).toMatchObject([
      { id: orbit, status: 'ENDED', otherPerson: { name: 'Lia' } },
    ])
    expect(data).toMatchObject({ blocksMade: [], reportsMade: [] })
    for (const secret of [teo.email, teo.id, 'relato que só o Teo escreveu', 'HARASSMENT'])
      expect(text).not.toContain(secret)
  })

  it('nunca traz senha, segredo nem token', async () => {
    const { text } = await exportOf(lia)
    const [account, session] = await Promise.all([
      db.account.findFirstOrThrow({ where: { userId: lia.id } }),
      db.session.findFirstOrThrow({ where: { userId: lia.id } }),
    ])
    expect(text).not.toContain(account.password)
    expect(text).not.toContain(session.token)
    expect(text).not.toMatch(/"\w*(password|token|secret|backupCodes)\w*":/i)
  })

  it('traz o que a própria pessoa fez', async () => {
    const { data } = await exportOf(teo)
    expect(data.blocksMade).toMatchObject([{ name: 'Lia' }])
    expect(data.reportsMade).toMatchObject([
      { orbitId: orbit, reason: 'HARASSMENT', reportedName: 'Lia' },
    ])
  })

  it('deixa de trazer a órbita 30 dias depois do fim', async () => {
    await db.orbit.update({ where: { id: orbit }, data: { endedAt: daysAgo(31) } })
    expect((await exportOf(lia)).data.orbits).toEqual([])
  })

  it('pede sessão', async () => {
    expect((await exportOf(new Member())).status).toBe(401)
  })
})

describe('exclusão da conta', () => {
  it('confere a senha e a origem', async () => {
    const [lia] = (await people(1)) as [Member]
    expect(await remove(lia, { password: 'outra senha qualquer' })).toMatchObject({
      status: 400,
      data: { code: 'INVALID_PASSWORD' },
    })
    expect(await remove(lia, {})).toMatchObject({ status: 400 })
    const foreign = await lia.send(deleteRoute, '/api/account/delete', {
      body: { password: PASSWORD },
      headers: { origin: 'https://outro.example' },
    })
    expect(foreign.status).toBe(403)
    expect(await db.user.count({ where: { id: lia.id } })).toBe(1)
  })

  it('limita as tentativas de senha', async () => {
    const [lia] = (await people(1)) as [Member]
    for (let i = 0; i < 5; i++) await remove(lia, { password: 'errada' })
    expect((await remove(lia)).data.code).toBe('TOO_MANY_ATTEMPTS')
  })

  it('encerra as órbitas, desfaz bloqueios e guarda a denúncia recebida', async () => {
    const [lia, teo, eva, ana] = (await people(4)) as [Member, Member, Member, Member]
    const shared = await linked(lia, teo)
    const alone = await lia.createOrbit()
    const withEva = await linked(eva, lia)
    expect((await eva.orbit(withEva, 'report', { body: { reason: 'OTHER' } })).status).toBe(200)
    const withAna = await linked(lia, ana)
    expect((await lia.orbit(withAna, 'report', { body: { reason: 'CONTENT' } })).status).toBe(200)
    expect((await lia.orbit(withAna, 'block')).status).toBe(200)
    const cookie = new Headers(lia.headers())

    const { status, headers } = await remove(lia)
    expect(status).toBe(200)
    expect(headers.getSetCookie().join()).toMatch(/session_token=;.*Max-Age=0/)
    expect(await findCurrentUser(cookie)).toBeNull()
    expect(await db.user.count({ where: { id: lia.id } })).toBe(0)
    expect(await db.session.count({ where: { userId: lia.id } })).toBe(0)

    // Quem ficou vê a órbita encerrada, sem a pessoa que saiu, e ainda pode exportá-la.
    expect(await db.orbit.findUnique({ where: { id: shared } })).toMatchObject({ status: 'ENDED' })
    expect(await db.orbitMember.findMany({ where: { orbitId: shared } })).toMatchObject([
      { userId: teo.id },
    ])
    expect((await exportOf(teo)).data.orbits).toMatchObject([{ id: shared, otherPerson: null }])
    expect(await db.orbit.count({ where: { id: alone } })).toBe(0)
    expect(await db.block.count({ where: { blockerId: lia.id } })).toBe(0)

    expect(await db.report.findFirst({ where: { orbitId: withEva } })).toMatchObject({
      reporterId: eva.id,
      reportedId: null,
      reportedName: 'Lia',
      reportedEmail: lia.email,
    })
    expect(await db.report.findFirst({ where: { orbitId: withAna } })).toMatchObject({
      reporterId: null,
      reportedId: ana.id,
      reportedName: null,
    })
    await waitForMail(lia.email, /foi excluída/)
  }, 30_000)

  it('sem senha, só com entrada recente pelo Google', async () => {
    const make = async (minutes: number) => {
      const id = crypto.randomUUID()
      const email = `google-${id}@example.com`
      await db.user.create({ data: { id, name: 'Ivo', email, emailVerified: true } })
      const user = {
        id,
        email,
        hasPassword: false,
        sessionStartedAt: new Date(Date.now() - minutes * 60_000),
      }
      return user as CurrentUser
    }
    await expect(deleteAccount(await make(11), undefined)).rejects.toMatchObject({
      status: 403,
      code: 'SIGN_IN_AGAIN',
    })
    const recent = await make(2)
    await deleteAccount(recent, undefined)
    expect(await db.user.count({ where: { id: recent.id } })).toBe(0)
  })
})

describe('limpeza diária', () => {
  const call = (authorization?: string) =>
    cleanupRoute(
      new Request(`${testEnv.APP_URL}/api/cron/cleanup`, {
        headers: authorization ? { authorization } : {},
      }),
    )
  const SECRET = 'segredo-do-cron-usado-so-nos-testes'

  it('não existe sem segredo e recusa segredo errado', async () => {
    expect((await call(`Bearer ${SECRET}`)).status).toBe(404)
    process.env.CRON_SECRET = SECRET
    expect((await call()).status).toBe(401)
    expect((await call(`Bearer ${SECRET}x`)).status).toBe(401)
  })

  it('apaga o que passou do prazo e mantém o resto', async () => {
    process.env.CRON_SECRET = SECRET
    const [a, b] = (await people(2)) as [Member, Member]
    const old = await linked(a, b)
    const recent = await a.createOrbit()
    await a.orbit(old, 'end')
    await a.orbit(recent, 'end')
    await db.orbit.update({ where: { id: old }, data: { endedAt: daysAgo(31) } })
    const pending = await b.createOrbit()
    await db.invite.updateMany({ where: { orbitId: pending }, data: { expiresAt: daysAgo(31) } })
    const expired = await db.session.create({
      data: {
        id: crypto.randomUUID(),
        token: crypto.randomUUID(),
        userId: a.id,
        expiresAt: daysAgo(1),
      },
    })

    const response = await call(`Bearer ${SECRET}`)
    expect(response.status).toBe(200)
    expect(await db.orbit.count({ where: { id: old } })).toBe(0)
    expect(await db.orbit.count({ where: { id: recent } })).toBe(1)
    expect(await db.invite.count({ where: { orbitId: pending } })).toBe(0)
    expect(await db.orbit.count({ where: { id: pending } })).toBe(1)
    expect(await db.session.count({ where: { id: expired.id } })).toBe(0)
    expect(await findCurrentUser(new Headers(a.headers()))).not.toBeNull()
  })
})
