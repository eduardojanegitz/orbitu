import { expect } from 'vitest'
import { VOTE_VALUES } from '@/modules/discovery/rules'
import { toWall } from '@/modules/planning/time'
import { getDb } from '@/platform/db'
import { makeItems } from './items'
import type { Member } from './member'
import { expectConsistent, inParallel } from './votes'

const DAY = 24 * 60 * 60 * 1000
const SP = 'America/Sao_Paulo'
const any = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!

type Sent = { who: Member; clientId: string; text: string; status: number; seq?: number }

/**
 * Os dois usando tudo ao mesmo tempo: voto, mensagem (às vezes enviada duas vezes), plano,
 * realizado, favorito, reação e leitura. `endAfter` encerra a órbita no meio.
 */
export async function storm(
  orbit: string,
  pair: [Member, Member],
  { moves = 240, width = 6, endAfter = Infinity } = {},
) {
  const db = getDb()
  const items = (await makeItems(4)).map(({ id }) => id)
  const sent: Sent[] = []
  const statuses: Record<string, Record<number, number>> = {}
  const act = async (who: Member, action: string, body: object) => {
    const { status, data } = await who.orbit(orbit, action, { body })
    const counts = (statuses[action] ??= {})
    counts[status] = (counts[status] ?? 0) + 1
    return { status, data: data as { seq?: number } }
  }
  const kinds = ['votes', 'votes', 'messages', 'messages', 'plan', 'plan'] as const
  const others = ['cancel-plan', 'experience', 'favorite', 'react', 'read', 'seen'] as const
  let done = 0
  await inParallel(
    Array.from({ length: moves }, () => any([...kinds, ...others])),
    width,
    async (action) => {
      if (done++ === endAfter) return act(any(pair), 'end', {})
      const who = any(pair)
      const itemId = any(items)
      const revision = async () =>
        (await db.plan.findFirst({ where: { match: { orbitId: orbit, itemId } } }))?.revision ??
        null
      if (action === 'votes') {
        const value = any(['LIKE', 'LIKE', 'LIKE', ...VOTE_VALUES] as const)
        return act(who, action, { itemId, value, endMatch: true, endPlan: true })
      }
      if (action === 'messages') {
        const message = { clientId: crypto.randomUUID(), text: `m${sent.length}` }
        const tries = await Promise.all(
          Array.from({ length: any([1, 1, 2]) }, () => act(who, action, message)),
        )
        for (const { status, data } of tries) sent.push({ who, ...message, status, seq: data.seq })
        return
      }
      if (action === 'plan') {
        const when = toWall(new Date(Date.now() + any([2, 3, 4, 5, 6]) * DAY), SP)
        return act(who, action, { itemId, ...when, timeZone: SP, revision: await revision() })
      }
      if (action === 'cancel-plan') {
        const current = await revision()
        return current && act(who, action, { itemId, revision: current })
      }
      if (action === 'experience')
        return act(who, action, { itemId, completed: any([true, false]) })
      if (action === 'favorite') return act(who, action, { itemId, favorite: any([true, false]) })
      if (action === 'react') {
        const message = await db.message.findFirst({ where: { orbitId: orbit } })
        return message && act(who, action, { id: message.id, reaction: any(['LOVE', null]) })
      }
      return act(who, action, action === 'read' ? { seq: 1 } : {})
    },
  )
  return { sent, statuses }
}

/** O que tem de valer depois de qualquer mistura das ações acima. */
export async function expectCoherent(orbit: string, sent: Sent[]) {
  const db = getDb()
  await expectConsistent(orbit)
  const messages = await db.message.findMany({
    where: { orbitId: orbit },
    orderBy: { seq: 'asc' },
  })
  // Posições sem buraco nem repetição.
  expect(messages.map(({ seq }) => seq)).toEqual(messages.map((_, i) => i + 1))
  // Toda mensagem aceita existe uma vez, na posição que a resposta informou; recusada, não existe.
  const accepted = sent.filter(({ status }) => status === 200)
  const bySeq = new Map(messages.map((message) => [message.seq, message]))
  for (const { clientId, text, seq } of accepted)
    expect(bySeq.get(seq!)).toMatchObject({ kind: 'TEXT', clientId, text })
  expect(messages.filter(({ kind }) => kind === 'TEXT')).toHaveLength(
    new Set(accepted.map(({ clientId }) => clientId)).size,
  )
  const matches = await db.match.findMany({ where: { orbitId: orbit }, include: { plan: true } })
  for (const { id, status, experience, plan } of matches) {
    const cards = messages.filter(({ matchId }) => matchId === id)
    expect(cards.filter(({ kind }) => kind === 'MATCH')).toHaveLength(1)
    if (status === 'INACTIVE') expect(experience).not.toBe('PLANNED')
    if (experience === 'PENDING') expect(plan).toBeNull()
    if (experience === 'PLANNED') expect(plan).not.toBeNull()
    // A conversa conta a mesma data que o plano.
    const told = cards.findLast(({ kind }) => kind === 'PLAN_SET' || kind === 'PLAN_CHANGED')
    if (plan) expect(told?.planAt).toEqual(plan.startsAt)
  }
  return { messages: messages.length, matches: matches.length }
}
