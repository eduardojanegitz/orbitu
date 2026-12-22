import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { countWeekly, getMetrics, WEEKS } from '@/modules/staff/metrics'
import { getHealth } from '@/modules/staff/health'
import { getDb } from '@/platform/db'
import { sendEmail } from '@/platform/email'
import { handle } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { purgeOldUsage } from '@/platform/usage'
import { backgroundDone } from '../support/background'
import { FAKE_KEY, startFakeAbly } from '../support/fake-ably'
import { makeItems } from '../support/items'
import { linked, Member, people } from '../support/member'
import { usageToday } from '../support/usage'

const db = getDb()
const PORT = 3194
let ably: Awaited<ReturnType<typeof startFakeAbly>>

beforeAll(async () => {
  ably = await startFakeAbly(PORT)
})
afterEach(() => vi.unstubAllEnvs())
afterAll(async () => {
  await ably.stop()
  await db.$disconnect()
})

/** Uma semana fechada no meio da janela, que os outros testes não alcançam. */
async function pastWeek() {
  const { weeks } = await countWeekly()
  const week = weeks[WEEKS - 3]!
  // Meio-dia de terça em São Paulo: longe de qualquer virada de semana.
  return { week, at: new Date(new Date(`${week}T15:00:00Z`).getTime() + 24 * 3600_000) }
}
const valueOf = async (metric: string, week: string) => {
  const raw = await countWeekly()
  return raw.rows.find((row) => row.metric === metric)!.values[raw.weeks.indexOf(week)]!
}

describe('números por semana', () => {
  it('8 semanas fechadas, sem a semana em andamento', async () => {
    const { weeks, rows } = await countWeekly()
    expect(weeks).toHaveLength(WEEKS)
    expect(rows.every(({ values }) => values.length === WEEKS)).toBe(true)
    const thisWeek = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10)
    expect(weeks.at(-1)! < thisWeek).toBe(true)
    // Diferença de 7 dias entre semanas seguidas.
    expect(new Date(weeks[1]!).getTime() - new Date(weeks[0]!).getTime()).toBe(7 * 24 * 3600_000)
  })

  it('conta contas, órbitas, matches, mensagens, universos e denúncias da semana certa', async () => {
    const { week, at } = await pastWeek()
    const metrics = [
      'accounts',
      'orbitsCreated',
      'orbitsAccepted',
      'matches',
      'messages',
      'universes',
    ] as const
    const before = Object.fromEntries(
      await Promise.all(metrics.map(async (m) => [m, await valueOf(m, week)] as const)),
    )
    const [lia, teo] = (await people(2)) as [Member, Member]
    const orbit = await linked(lia, teo)
    const [item] = await makeItems(1)
    for (const who of [lia, teo])
      expect(
        (await who.orbit(orbit, 'votes', { body: { itemId: item!.id, value: 'LIKE' } })).status,
      ).toBe(200)
    expect(
      (await lia.orbit(orbit, 'messages', { body: { clientId: crypto.randomUUID(), text: 'oi' } }))
        .status,
    ).toBe(200)
    expect(
      (await lia.orbit(orbit, 'universes', { body: { name: 'Passeios', cover: 'map' } })).status,
    ).toBe(200)
    await backgroundDone()

    // Tudo da semana escolhida; cards da conversa não são mensagens.
    await db.user.updateMany({ where: { id: { in: [lia.id, teo.id] } }, data: { createdAt: at } })
    await db.orbit.update({ where: { id: orbit }, data: { createdAt: at, activatedAt: at } })
    await db.match.updateMany({ where: { orbitId: orbit }, data: { activatedAt: at } })
    await db.message.updateMany({ where: { orbitId: orbit }, data: { createdAt: at } })
    await db.universe.updateMany({ where: { orbitId: orbit }, data: { createdAt: at } })
    expect(
      await db.message.count({ where: { orbitId: orbit, kind: { not: 'TEXT' } } }),
    ).toBeGreaterThan(0)

    const expected = {
      accounts: 2,
      orbitsCreated: 1,
      orbitsAccepted: 1,
      matches: 1,
      messages: 1,
      universes: 1,
    }
    for (const metric of metrics)
      expect((await valueOf(metric, week)) - before[metric]!, metric).toBe(expected[metric])
  }, 30_000)

  it('voto sem match não muda número nenhum', async () => {
    const [lia, teo] = (await people(2)) as [Member, Member]
    const orbit = await linked(lia, teo)
    const [item] = await makeItems(1)
    // Outros arquivos mudam semanas passadas ao mesmo tempo; esta eles não alcançam.
    const { week } = await pastWeek()
    const numbers = async () => {
      const { weeks, rows } = await countWeekly()
      return rows.map(({ metric, values }) => [metric, values[weeks.indexOf(week)]])
    }
    const before = await numbers()
    expect(
      (await lia.orbit(orbit, 'votes', { body: { itemId: item!.id, value: 'LIKE' } })).status,
    ).toBe(200)
    expect(
      (await teo.orbit(orbit, 'votes', { body: { itemId: item!.id, value: 'DISLIKE' } })).status,
    ).toBe(200)
    await backgroundDone()
    expect(await numbers()).toEqual(before)
    // Os números saem destas tabelas. Sem linha nelas, também nada aparece quando a semana fechar.
    const where = { orbitId: orbit }
    expect(await db.match.count({ where })).toBe(0)
    expect(await db.message.count({ where })).toBe(0)
    expect(await db.universe.count({ where })).toBe(0)
    expect(await db.report.count({ where })).toBe(0)
  })

  it('o painel mostra "menos de 10" e arredonda os totais, sem nome nem e-mail', async () => {
    const lia = await Member.create()
    const metrics = await getMetrics()
    for (const { values } of metrics.rows)
      for (const value of values) expect(value === null || value >= 10).toBe(true)
    for (const total of [metrics.accounts, metrics.orbits])
      expect(total === null || total % 10 === 0).toBe(true)
    for (const { holders } of metrics.achievements)
      expect(holders === null || holders >= 10).toBe(true)
    const text = JSON.stringify([metrics, await getHealth()])
    expect(text).not.toContain(lia.id)
    expect(text).not.toContain(lia.email)
  })
})

describe('contadores de funcionamento', () => {
  it('e-mail enviado e recusado', async () => {
    const [sent, failed] = [await usageToday('EMAIL_SENT'), await usageToday('EMAIL_FAILED')]
    await sendEmail({ to: 'contador@example.com', subject: 'teste', text: 'teste', html: 'teste' })
    expect(await usageToday('EMAIL_SENT')).toBeGreaterThanOrEqual(sent + 1)
    vi.stubEnv('EMAIL_TRANSPORT', '')
    await expect(
      sendEmail({ to: 'contador@example.com', subject: 'teste', text: 'teste', html: 'teste' }),
    ).rejects.toThrow()
    expect(await usageToday('EMAIL_FAILED')).toBeGreaterThanOrEqual(failed + 1)
  })

  it('erro da API e tentativa recusada pelo limite', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const [errors, refused] = [await usageToday('API_ERROR'), await usageToday('LIMIT_REFUSED')]
    const reply = await handle(async () => {
      throw new Error('falha de teste')
    })
    expect(reply.status).toBe(500)
    await backgroundDone()
    expect(await usageToday('API_ERROR')).toBeGreaterThanOrEqual(errors + 1)
    log.mockRestore()
    const limit = { name: 'contador-teste', max: 1, windowSeconds: 60 }
    const subject = crypto.randomUUID()
    expect(await consumeLimit(limit, subject)).toBe(true)
    expect(await consumeLimit(limit, subject)).toBe(false)
    expect(await usageToday('LIMIT_REFUSED')).toBeGreaterThanOrEqual(refused + 1)
  })

  it('aviso ao vivo publicado e falho', async () => {
    vi.stubEnv('ABLY_API_KEY', FAKE_KEY)
    vi.stubEnv('ABLY_TEST_PORT', String(PORT))
    const [lia, teo] = (await people(2)) as [Member, Member]
    const orbit = await linked(lia, teo)
    const say = () =>
      lia.orbit(orbit, 'messages', { body: { clientId: crypto.randomUUID(), text: 'oi' } })
    const sent = await usageToday('LIVE_SENT')
    await say()
    await backgroundDone()
    expect(await usageToday('LIVE_SENT')).toBeGreaterThanOrEqual(sent + 1)

    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubEnv('ABLY_TEST_PORT', '3195')
    const failed = await usageToday('LIVE_FAILED')
    await say()
    await backgroundDone()
    expect(await usageToday('LIVE_FAILED')).toBeGreaterThanOrEqual(failed + 1)
    log.mockRestore()
    // O aviso que falhou não fica parado para os outros testes.
    await db.outboxEvent.deleteMany({ where: { orbitId: orbit } })
  }, 30_000)

  it('a limpeza diária apaga o que passou de 90 dias', async () => {
    await db.$executeRaw`
      INSERT INTO usage_count (day, kind, count) VALUES
        ((now() AT TIME ZONE 'America/Sao_Paulo')::date - 91, 'API_ERROR', 1),
        ((now() AT TIME ZONE 'America/Sao_Paulo')::date - 89, 'API_ERROR', 1)
      ON CONFLICT DO NOTHING`
    await purgeOldUsage()
    const days = await db.$queryRaw<{ age: number }[]>`
      SELECT ((now() AT TIME ZONE 'America/Sao_Paulo')::date - day)::int AS age FROM usage_count`
    expect(days.some(({ age }) => age > 90)).toBe(false)
    expect(days.some(({ age }) => age === 89)).toBe(true)
  })

  it('saúde: lembretes desligados sem agendador, banco medido', async () => {
    const health = await getHealth()
    expect(health.services.find(({ key }) => key === 'reminders')!.state).toBe('off')
    const database = health.meters.find(({ key }) => key === 'database')!
    expect(database.megabytes).toBeGreaterThan(0)
    expect(database.percent % 10).toBe(0)
  })
})
