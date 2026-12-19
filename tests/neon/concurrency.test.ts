import { afterAll, beforeAll, expect, it } from 'vitest'
import { VOTE_VALUES, type VoteInput } from '@/modules/discovery/rules'
import { castVote } from '@/modules/discovery/votes'
import { requireOrbitAccess, type OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'
import { makeItems } from '../support/items'
import { linked, people, type Member } from '../support/member'
import { expectCoherent, storm } from '../support/storm'
import { expectConsistent, inParallel } from '../support/votes'

const db = getDb()
const cast = (access: OrbitAccess, itemId: string, value: VoteInput['value']) =>
  castVote(access, { itemId, value, endMatch: true })

const timings = (list: number[]) => {
  const sorted = list.toSorted((a, b) => a - b)
  const at = (part: number) => Math.round(sorted[Math.floor((sorted.length - 1) * part)]!)
  return `mediana ${at(0.5)} ms, p95 ${at(0.95)} ms, máximo ${at(1)} ms`
}
const timed = async <T>(into: number[], run: () => Promise<T>) => {
  const start = performance.now()
  const result = await run()
  into.push(performance.now() - start)
  return result
}

let orbit: string, asLia: OrbitAccess, asTeo: OrbitAccess
beforeAll(async () => {
  const [lia, teo] = (await people(2)) as [Member, Member]
  orbit = await linked(lia, teo)
  asLia = await requireOrbitAccess(lia.id, orbit)
  asTeo = await requireOrbitAccess(teo.id, orbit)
})
afterAll(() => db.$disconnect())

it('a rede e a versão do banco', async () => {
  const [row] = await db.$queryRaw<{ version: string }[]>`SHOW server_version`
  const pings: number[] = []
  for (let i = 0; i < 20; i++) await timed(pings, () => db.$queryRaw`SELECT 1`)
  console.log(`PostgreSQL ${Object.values(row!)[0]}; ida e volta: ${timings(pings)}`)
})

it('200 pares de likes simultâneos: nenhum match perdido nem duplicado', async () => {
  const items = await makeItems(200)
  const times: number[] = []
  const news: string[] = []
  for (const { id } of items) {
    const both = await Promise.all(
      [asLia, asTeo].map((who) => timed(times, () => cast(who, id, 'LIKE'))),
    )
    news.push(...both.flatMap(({ match }) => (match?.isNew ? [match.id] : [])))
  }
  const where = { orbitId: orbit, itemId: { in: items.map(({ id }) => id) } }
  expect(await db.match.count({ where: { ...where, status: 'ACTIVE' } })).toBe(200)
  expect(news).toHaveLength(200)
  expect(new Set(news).size).toBe(200)
  await expectConsistent(orbit)
  console.log(`voto simultâneo: ${timings(times)}`)
})

it('300 mudanças aleatórias, até 6 ao mesmo tempo, terminam coerentes', async () => {
  const items = await makeItems(8)
  const any = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!
  const moves = Array.from({ length: 300 }, () => ({
    who: any([asLia, asTeo]),
    id: any(items).id,
    value: any(['LIKE', 'LIKE', ...VOTE_VALUES] as const),
  }))
  const times: number[] = []
  await inParallel(moves, 6, ({ who, id, value }) => timed(times, () => cast(who, id, value)))
  await expectConsistent(orbit)
  console.log(`voto em rajada: ${timings(times)}`)
})

it('um convite disputado por 6 pessoas tem um só vencedor', async () => {
  const [host, ...rivals] = (await people(7)) as [Member, ...Member[]]
  const id = await host.createOrbit()
  const { token } = await host.inviteOf(id)
  const replies = await Promise.all(rivals.map((rival) => rival.join(token)))
  expect(replies.filter(({ status }) => status === 200)).toHaveLength(1)
  expect(await db.orbitMember.count({ where: { orbitId: id } })).toBe(2)
})

it('voto e encerramento simultâneos: nada é gravado depois do fim', async () => {
  const [a, b] = (await people(2)) as [Member, Member]
  const id = await linked(a, b)
  const items = await makeItems(6)
  const [ended, ...votes] = await Promise.all([
    a.orbit(id, 'end'),
    ...items.map((item) => b.orbit(id, 'votes', { body: { itemId: item.id, value: 'LIKE' } })),
  ])
  expect(ended.status).toBe(200)
  const saved = votes.filter(({ status }) => status === 200).length
  expect(votes.every(({ status }) => status === 200 || status === 404)).toBe(true)
  expect(await db.vote.count({ where: { orbitId: id } })).toBe(saved)
})

it('a dupla usando voto, conversa e plano ao mesmo tempo termina coerente', async () => {
  const pair = (await people(2)) as [Member, Member]
  const id = await linked(...pair)
  const start = performance.now()
  const { sent, statuses } = await storm(id, pair, { width: 4 })
  console.log(
    `240 ações em ${Math.round(performance.now() - start)} ms: ${JSON.stringify(statuses)}`,
  )
  expect(Object.values(statuses).some((counts) => 500 in counts)).toBe(false)
  await expectCoherent(id, sent)
})
