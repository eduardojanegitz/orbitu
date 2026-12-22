import { globSync, readFileSync } from 'node:fs'
import { afterAll, describe, expect, it } from 'vitest'
import { POST as acceptRoute } from '@/app/api/account/accept-terms/route'
import { POST as deleteRoute } from '@/app/api/account/delete/route'
import { GET as exportRoute } from '@/app/api/account/export/route'
import { POST as preferencesRoute } from '@/app/api/account/preferences/route'
import { GET as continueRoute } from '@/app/continuar/route'
import { TERMS_VERSION } from '@/modules/identity/rules'
import { getDb } from '@/platform/db'
import { linked, Member, people } from '../support/member'
import { PASSWORD } from '../support/person'

const db = getDb()
afterAll(() => db.$disconnect())

const OLD = new Date('2026-12-01T12:00:00Z')
/** Como quem aceitou um texto que já mudou. */
const outdate = (who: Member) =>
  db.user.update({
    where: { id: who.id },
    data: { termsVersion: 'versao-antiga', termsAcceptedAt: OLD, ageConfirmedAt: OLD },
  })
const accept = (who: Member, version = TERMS_VERSION) =>
  who.send(acceptRoute, '/api/account/accept-terms', { body: { termsAccepted: true, version } })
const exported = (who: Member) => who.send(exportRoute, '/api/account/export', { method: 'GET' })
const arrival = async (who: Member) =>
  (await who.send(continueRoute, '/continuar', { method: 'GET' })).headers.get('location')
const rowOf = (who: Member) => db.user.findUniqueOrThrow({ where: { id: who.id } })

describe('quando os textos mudam de sentido', () => {
  it('o app para até o aceite, e volta a funcionar depois dele', async () => {
    const [lia, teo] = (await people(2)) as [Member, Member]
    const orbit = await linked(lia, teo)
    await outdate(lia)

    const refused = await lia.orbit(orbit, 'messages', { method: 'GET' })
    expect(refused).toMatchObject({ status: 403, data: { code: 'TERMS_CHANGED' } })
    const change = () =>
      lia.send(preferencesRoute, '/api/account/preferences', {
        body: { sound: true },
      })
    expect(await change()).toMatchObject({ status: 403, data: { code: 'TERMS_CHANGED' } })
    expect(await arrival(lia)).toMatch(/\/aceite$/)
    // A outra pessoa não percebe nada.
    expect((await teo.orbit(orbit, 'messages', { method: 'GET' })).status).toBe(200)

    expect((await accept(lia)).status).toBe(200)
    const row = await rowOf(lia)
    expect(row.termsVersion).toBe(TERMS_VERSION)
    expect(row.termsAcceptedAt!.getTime()).toBeGreaterThan(OLD.getTime())
    // A idade já foi confirmada e não é pedida de novo.
    expect(row.ageConfirmedAt).toEqual(OLD)
    expect((await lia.orbit(orbit, 'messages', { method: 'GET' })).status).toBe(200)
    expect((await change()).status).toBe(200)
  })

  it('quem não aceita ainda baixa os dados e exclui a conta', async () => {
    const [lia] = (await people(1)) as [Member]
    await outdate(lia)
    const { status, text } = await exported(lia)
    expect(status).toBe(200)
    expect(text).toContain('versao-antiga')
    const removed = await lia.send(deleteRoute, '/api/account/delete', {
      body: { password: PASSWORD },
    })
    expect(removed.status).toBe(200)
    expect(await db.user.count({ where: { id: lia.id } })).toBe(0)
  })

  it('só vale o aceite do texto atual, marcado, e repetir não muda o momento', async () => {
    const [lia] = (await people(1)) as [Member]
    await outdate(lia)
    expect(await accept(lia, 'versao-antiga')).toMatchObject({
      status: 409,
      data: { code: 'TERMS_CHANGED' },
    })
    const unmarked = await lia.send(acceptRoute, '/api/account/accept-terms', {
      body: { termsAccepted: false, version: TERMS_VERSION },
    })
    expect(unmarked.status).toBe(400)
    expect((await rowOf(lia)).termsVersion).toBe('versao-antiga')

    await accept(lia)
    const { termsAcceptedAt } = await rowOf(lia)
    expect((await accept(lia)).status).toBe(200)
    expect((await rowOf(lia)).termsAcceptedAt).toEqual(termsAcceptedAt)
  })

  it('só as rotas combinadas funcionam sem o aceite', () => {
    const open = globSync('src/app/api/**/route.ts')
      .filter((file) => readFileSync(file, 'utf8').includes('outdated: true'))
      .map((file) => file.replaceAll('\\', '/').replace(/^src\/app\/api\/|\/route\.ts$/g, ''))
    expect(open.sort()).toEqual([
      'account/accept-terms',
      'account/delete',
      'account/export',
      'account/push',
    ])
  })
})

it('dá para denunciar quem parece menor de 18 anos', async () => {
  const [lia, teo] = (await people(2)) as [Member, Member]
  const orbit = await linked(lia, teo)
  expect((await lia.orbit(orbit, 'report', { body: { reason: 'UNDERAGE' } })).status).toBe(200)
  expect(await db.report.findFirstOrThrow({ where: { reporterId: lia.id } })).toMatchObject({
    reason: 'UNDERAGE',
    reportedId: teo.id,
  })
})
