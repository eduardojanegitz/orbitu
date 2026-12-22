import { afterAll, describe, expect, it } from 'vitest'
import { POST } from '@/app/api/screen-errors/route'
import { BACKUP_LATE_DAYS, backupState, getHealth, VERIFY_LATE_DAYS } from '@/modules/staff/health'
import { getDb } from '@/platform/db'
import { purgeOldScreenErrors } from '@/platform/screen-errors'
import { VERSION } from '@/platform/version'
import { testEnv } from '../support/test-env'

const db = getDb()
const ip = () => `test-${crypto.randomUUID()}`
const send = (body: unknown, from = ip(), origin = testEnv.APP_URL) =>
  POST(
    new Request(`${testEnv.APP_URL}/api/screen-errors`, {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json', 'x-forwarded-for': from },
      body: JSON.stringify(body),
    }),
  )
const total = async (where: object) =>
  (await db.screenError.aggregate({ where, _sum: { count: true } }))._sum.count ?? 0
const good = { kind: 'React #321', screen: '/orbitas/[id]/chat', version: VERSION }

afterAll(async () => {
  await db.screenError.deleteMany({ where: { kind: 'React #321' } })
  await db.$disconnect()
})

describe('erros de tela', () => {
  it('soma o mesmo erro em uma linha e aparece em Saúde', async () => {
    const before = await total(good)
    expect((await send(good)).status).toBe(200)
    expect((await send(good)).status).toBe(200)
    expect(await total(good)).toBe(before + 2)
    const health = await getHealth()
    expect(health.screens).toContainEqual(expect.objectContaining(good))
    expect(health.services.find(({ key }) => key === 'screens')!.state).toBe('alert')
  })

  it('valor inventado não entra no banco', async () => {
    const odd = 'pessoa@example.com'
    expect((await send({ kind: odd, screen: `/${odd}`, version: odd })).status).toBe(200)
    expect(
      await db.screenError.count({
        where: { OR: [{ kind: odd }, { screen: `/${odd}` }, { version: odd }] },
      }),
    ).toBe(0)
    expect(await total({ kind: 'Error', screen: 'outra', version: 'anterior' })).toBeGreaterThan(0)
  })

  it('recusa outro site, corpo errado e excesso', async () => {
    expect((await send(good, ip(), 'https://outro.example')).status).toBe(403)
    expect((await send({ kind: 'TypeError' })).status).toBe(400)
    const from = ip()
    const replies = await Promise.all(Array.from({ length: 22 }, () => send(good, from)))
    expect(replies.filter(({ status }) => status === 429)).toHaveLength(2)
  })

  it('some depois de 90 dias', async () => {
    const at = (days: number) => new Date(Date.now() - days * 24 * 3600_000)
    const base = { kind: 'React #321', screen: 'outra', version: 'anterior', count: 1 }
    await db.screenError.createMany({
      data: [
        { ...base, day: at(95) },
        { ...base, day: at(80) },
      ],
    })
    await purgeOldScreenErrors()
    expect(await db.screenError.count({ where: { ...base, day: { lt: at(70) } } })).toBe(1)
  })
})

describe('estado da cópia', () => {
  it('avisa quando a cópia ou a conferência atrasa', () => {
    const now = Date.now()
    const ago = (days: number) => new Date(now - days * 24 * 3600_000)
    const state = (made: number, checked: number | null) =>
      backupState({ createdAt: ago(made), verifiedAt: checked === null ? null : ago(checked) }, now)
    expect(backupState(null)).toBe('off')
    expect(state(1, 6)).toBe('ok')
    expect(state(BACKUP_LATE_DAYS + 0.1, 1)).toBe('alert')
    expect(state(0, VERIFY_LATE_DAYS + 0.1)).toBe('alert')
    expect(state(0, null)).toBe('alert')
  })
})
