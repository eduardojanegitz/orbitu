import { afterAll, describe, expect, it } from 'vitest'
import { getDb } from '@/platform/db'
import { linked, people, type Member } from '../support/member'
import { expectCoherent, storm } from '../support/storm'

const db = getDb()
afterAll(() => db.$disconnect())

/** 409: alguém mudou antes. 404 do realizado e do favorito: ainda não há match. */
const EXPECTED = [200, 404, 409]

describe('a dupla usando tudo ao mesmo tempo', () => {
  it('cinco rodadas terminam coerentes, sem erro interno', async () => {
    for (let round = 0; round < 5; round++) {
      const pair = (await people(2)) as [Member, Member]
      const orbit = await linked(...pair)
      const { sent, statuses } = await storm(orbit, pair)
      const codes = Object.values(statuses).flatMap((counts) => Object.keys(counts).map(Number))
      expect(
        codes.filter((code) => !EXPECTED.includes(code)),
        JSON.stringify(statuses),
      ).toEqual([])
      // Com a órbita ativa, nenhuma mensagem nem voto é recusado.
      expect(Object.keys({ ...statuses.messages, ...statuses.votes })).toEqual(['200'])
      const { messages, matches } = await expectCoherent(orbit, sent)
      expect(messages).toBeGreaterThan(20)
      expect(matches).toBeGreaterThan(0)
    }
  }, 120_000)

  it('encerrar no meio: o que foi aceito fica, e nada entra depois', async () => {
    for (let round = 0; round < 5; round++) {
      const pair = (await people(2)) as [Member, Member]
      const orbit = await linked(...pair)
      const { sent, statuses } = await storm(orbit, pair, { moves: 120, endAfter: 60 })
      expect(statuses.end).toEqual({ 200: 1 })
      const codes = Object.values(statuses).flatMap((counts) => Object.keys(counts).map(Number))
      expect(
        codes.filter((code) => !EXPECTED.includes(code)),
        JSON.stringify(statuses),
      ).toEqual([])
      const { endedAt } = await db.orbit.findUniqueOrThrow({ where: { id: orbit } })
      await expectCoherent(orbit, sent)
      expect(
        await db.message.count({ where: { orbitId: orbit, createdAt: { gt: endedAt! } } }),
      ).toBe(0)
    }
  }, 120_000)
})
