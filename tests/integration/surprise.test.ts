import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { getDb } from '@/platform/db'
import { makeItems, publishUniverseOf } from '../support/items'
import { linked, Member, people } from '../support/member'

const db = getDb()
let lia: Member, teo: Member, orbit: string, ids: string[]

const vote = (who: Member, itemId: string, value: string, rest = {}) =>
  who.orbit(orbit, 'votes', { body: { itemId, value, ...rest } })
const draw = async (who: Member, body = {}) => (await who.orbit(orbit, 'surprise', { body })).data
/** Tudo o que pode sair com este filtro. */
const possible = async (who: Member, body = {}) => {
  const drawn: string[] = []
  for (;;) {
    const { pick, restarted } = await draw(who, { ...body, drawn })
    if (!pick || restarted) return drawn.toSorted()
    drawn.push(pick.id)
  }
}

beforeEach(async () => {
  ;[lia, teo] = (await people(2)) as [Member, Member]
  orbit = await linked(lia, teo)
  ids = (await makeItems(7)).map(({ id }) => id)
  // A roleta é do universo em que cada pessoa está.
  const universeId = await publishUniverseOf(ids[0]!)
  for (const who of [lia, teo])
    expect((await who.orbit(orbit, 'universe', { body: { universeId } })).status).toBe(200)
  await db.item.updateMany({ where: { id: { in: ids.slice(0, 2) } }, data: { season: 3 } })
  for (const id of ids.slice(0, 5)) {
    await vote(lia, id, 'LIKE')
    await vote(teo, id, 'LIKE')
  }
  // Só um curtiu: não existe para o sorteio.
  await vote(lia, ids[5]!, 'LIKE')
  await vote(teo, ids[6]!, 'LIKE')
}, 30_000)
afterAll(() => db.$disconnect())

describe('modo surpresa', () => {
  it('sorteia só matches ativos e sem data, iguais para os dois', async () => {
    const plan = {
      itemId: ids[2],
      date: `${new Date().getFullYear() + 1}-06-01`,
      time: '20:00',
      timeZone: 'UTC',
    }
    expect((await teo.orbit(orbit, 'plan', { body: { ...plan, revision: null } })).status).toBe(200)
    await teo.orbit(orbit, 'experience', { body: { itemId: ids[3], completed: true } })
    await vote(teo, ids[4]!, 'DISLIKE', { endMatch: true })
    const open = ids.slice(0, 2).toSorted()
    expect(await possible(lia)).toEqual(open)
    expect(await possible(teo)).toEqual(open)
    expect(await possible(lia, { again: true })).toEqual([ids[3]])
    expect(await possible(lia, { season: 3 })).toEqual(open)
    expect(await draw(lia, { season: 4 })).toEqual({
      count: 0,
      pick: null,
      wheel: [],
      restarted: false,
    })
  })

  it('leva só o necessário, e não grava nada', async () => {
    const tables = () =>
      Promise.all([
        db.message.count({ where: { orbitId: orbit } }),
        db.outboxEvent.count({ where: { orbitId: orbit } }),
        db.match.findMany({ where: { orbitId: orbit }, orderBy: { id: 'asc' } }),
      ])
    const before = await tables()
    const { pick, wheel, count } = await draw(lia)
    expect(count).toBe(5)
    expect(Object.keys(pick).toSorted()).toEqual(
      ['episode', 'form', 'id', 'image', 'season', 'title', 'titleLanguage'].toSorted(),
    )
    expect(wheel.map(({ id }: { id: string }) => id)).toContain(pick.id)
    expect(Object.keys(wheel[0]).toSorted()).toEqual(['episode', 'form', 'id', 'season', 'title'])
    expect(await tables()).toEqual(before)
  })

  it('recusa pedido malformado', async () => {
    for (const body of [{ drawn: ['x'] }, { season: 1.5 }, { favorites: true }, { again: 1 }])
      expect((await lia.orbit(orbit, 'surprise', { body })).status).toBe(400)
  })
})
