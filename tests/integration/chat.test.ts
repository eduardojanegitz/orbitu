import { readdirSync, readFileSync } from 'node:fs'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { GET as exportRoute } from '@/app/api/account/export/route'
import { POST as blockEndedRoute } from '@/app/api/ended/[id]/block/route'
import { POST as reportEndedRoute } from '@/app/api/ended/[id]/report/route'
import { GET as messagesRoute } from '@/app/api/orbits/[id]/messages/route'
import { getReportable } from '@/modules/chat/excerpts'
import type { ChatMessage } from '@/modules/chat/messages'
import { PAGE_SIZE, TEXT_MAX } from '@/modules/chat/rules'
import { countUnread } from '@/modules/chat/unread'
import { toWall } from '@/modules/planning/time'
import { requireOrbitAccess } from '@/modules/orbits/access'
import { leaveEverything } from '@/modules/orbits/departure'
import { listEnded } from '@/modules/orbits/safety'
import { getDb } from '@/platform/db'
import { makeItems } from '../support/items'
import { linked, Member, people } from '../support/member'

const db = getDb()
const DAY = 24 * 60 * 60 * 1000
const SP = 'America/Sao_Paulo'
let lia: Member, teo: Member, orbit: string

beforeEach(async () => {
  ;[lia, teo] = (await people(2)) as [Member, Member]
  orbit = await linked(lia, teo)
}, 30_000)
afterAll(() => db.$disconnect())

const post = (who: Member, action: string, body: object) => who.orbit(orbit, action, { body })
const send = (who: Member, text: string, clientId: string = crypto.randomUUID()) =>
  post(who, 'messages', { clientId, text })
async function read(who: Member, query = '') {
  const { status, data } = await who.send(
    (request) => messagesRoute(request, { params: Promise.resolve({ id: orbit }) }),
    `/api/orbits/${orbit}/messages${query}`,
    { method: 'GET' },
  )
  expect(status).toBe(200)
  return data.messages as ChatMessage[]
}
const unread = async (who: Member) =>
  (await who.orbit(orbit, 'unread', { method: 'GET' })).data.unread as number
const vote = (who: Member, itemId: string, value: string, rest = {}) =>
  post(who, 'votes', { itemId, value, ...rest })
async function makeMatch() {
  const [item] = await makeItems(1)
  await vote(lia, item!.id, 'LIKE')
  await vote(teo, item!.id, 'LIKE')
  return item!.id
}
const plan = (who: Member, itemId: string, days: number, revision: string | null) =>
  post(who, 'plan', {
    itemId,
    date: toWall(new Date(Date.now() + days * DAY), SP).date,
    time: '20:00',
    timeZone: SP,
    revision,
  })
const ended = (who: Member, route: typeof blockEndedRoute, body: object = {}) =>
  who.send(
    (request) => route(request, { params: Promise.resolve({ id: orbit }) }),
    `/api/ended/${orbit}/x`,
    { body },
  )

describe('mensagens', () => {
  it('chegam em ordem, com autor e sem interpretar o texto', async () => {
    const text = '<img src=x onerror=alert(1)> 👩‍🚀 **oi**\nlinha 2'
    await send(lia, text)
    await send(teo, '  oi  ')
    expect(await read(teo)).toMatchObject([
      { seq: 1, kind: 'TEXT', mine: false, clientId: null, text },
      { seq: 2, kind: 'TEXT', mine: true, text: 'oi' },
    ])
    expect((await read(lia)).map(({ mine }) => mine)).toEqual([true, false])
  })

  it('reenviar não duplica, nem ao mesmo tempo, e vale por pessoa', async () => {
    const id = crypto.randomUUID()
    const tries = await Promise.all(Array.from({ length: 8 }, () => send(lia, 'uma vez', id)))
    expect(tries.map(({ status }) => status)).toEqual(Array(8).fill(200))
    expect(new Set(tries.map(({ data }) => data.seq)).size).toBe(1)
    expect((await send(lia, 'outro texto', id)).data.seq).toBe(tries[0]!.data.seq)
    await send(teo, 'mesmo código, outra pessoa', id)
    expect((await read(lia)).map(({ text }) => text)).toEqual([
      'uma vez',
      'mesmo código, outra pessoa',
    ])
  })

  it('os dois escrevendo juntos não perdem nem repetem posição', async () => {
    const sent = await Promise.all(
      Array.from({ length: 20 }, (_, i) => send(i % 2 ? lia : teo, `n ${i}`)),
    )
    expect(sent.every(({ status }) => status === 200)).toBe(true)
    expect((await read(lia)).map(({ seq }) => seq)).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 1),
    )
  })

  it('recusa vazia, longa, campo a mais no lugar de card e o caractere que o banco não aceita', async () => {
    const clientId = crypto.randomUUID()
    for (const body of [
      { clientId, text: '   ' },
      { clientId, text: '\u0000' },
      { clientId, text: 'a'.repeat(TEXT_MAX + 1) },
      { clientId: 'x', text: 'oi' },
      { text: 'oi' },
    ])
      expect((await post(lia, 'messages', body)).status).toBe(400)
    expect((await send(lia, `a\u0000${'b'.repeat(TEXT_MAX - 1)}`)).status).toBe(200)
    expect((await read(lia))[0]!.text).toHaveLength(TEXT_MAX)
  })

  it('ninguém cria card: campos de sistema no pedido não têm efeito', async () => {
    const itemId = await makeMatch()
    const forged = { kind: 'MATCH', slot: 'B', matchId: itemId, seq: 99, planAt: new Date() }
    await post(lia, 'messages', { clientId: crypto.randomUUID(), text: 'forjada', ...forged })
    expect((await read(teo)).at(-1)).toMatchObject({ seq: 2, kind: 'TEXT', item: null, plan: null })
  })

  it('o banco recusa formatos impossíveis', async () => {
    const base = { orbitId: orbit, seq: 50 }
    const clientId = crypto.randomUUID()
    for (const data of [
      { ...base, kind: 'TEXT' as const, text: 'sem autor', clientId },
      { ...base, kind: 'MATCH' as const },
      { ...base, kind: 'PLAN_SET' as const, slot: 'A' as const },
      { ...base, kind: 'TEXT' as const, slot: 'A' as const, clientId, text: '' },
    ])
      await expect(db.message.create({ data })).rejects.toThrow()
  })

  it('pagina para trás e relê o que está na tela', async () => {
    await db.message.createMany({
      data: Array.from({ length: PAGE_SIZE + 5 }, (_, i) => ({
        orbitId: orbit,
        seq: i + 1,
        kind: 'TEXT' as const,
        slot: 'A' as const,
        clientId: crypto.randomUUID(),
        text: `n ${i + 1}`,
      })),
    })
    const latest = await read(lia)
    expect([latest[0]!.seq, latest.length]).toEqual([6, PAGE_SIZE])
    expect((await read(lia, '?before=6')).map(({ seq }) => seq)).toEqual([1, 2, 3, 4, 5])
    expect((await read(lia, '?from=34')).map(({ seq }) => seq)).toEqual([34, 35])
    for (const query of ['?before=0', '?from=x', '?before=2&from=1', '?outro=1']) {
      const { status } = await lia.send(
        (request) => messagesRoute(request, { params: Promise.resolve({ id: orbit }) }),
        `/api/orbits/${orbit}/messages${query}`,
        { method: 'GET' },
      )
      expect(status, query).toBe(400)
    }
  })

  it('só se conversa com a órbita ativa', async () => {
    orbit = await lia.createOrbit()
    expect((await send(lia, 'sozinha')).status).toBe(409)
  })

  it('limita rajadas', async () => {
    const key = crypto.randomUUID()
    const tries = await Promise.all(Array.from({ length: 61 }, () => send(lia, 'oi', key)))
    expect(tries.filter(({ status }) => status === 429)).toHaveLength(1)
  })
})

describe('apagar e reagir', () => {
  it('apagar tira o texto do banco, para os dois, e só vale na própria', async () => {
    await send(lia, 'segredo que escapou')
    const [message] = await read(lia)
    const id = message!.id
    await post(teo, 'react', { id, reaction: 'WOW' })
    expect((await post(teo, 'delete-message', { id })).data.code).toBe('MESSAGE_NOT_FOUND')
    for (let i = 0; i < 2; i++) expect((await post(lia, 'delete-message', { id })).status).toBe(200)
    expect(await read(teo)).toMatchObject([
      { id, seq: 1, text: null, reactions: { mine: null, theirs: null } },
    ])
    expect((await db.message.findUniqueOrThrow({ where: { id } })).text).toBeNull()
    expect((await post(teo, 'react', { id, reaction: 'LOVE' })).status).toBe(404)
  })

  it('cards não são apagados', async () => {
    await makeMatch()
    const [card] = await read(lia)
    expect((await post(lia, 'delete-message', { id: card!.id })).status).toBe(404)
    expect((await post(lia, 'react', { id: card!.id, reaction: 'FIRE' })).status).toBe(200)
  })

  it('uma reação por pessoa, que troca e sai', async () => {
    await send(lia, 'oi')
    const { id } = (await read(lia))[0]!
    const reactions = async (who: Member) => (await read(who))[0]!.reactions
    await post(teo, 'react', { id, reaction: 'LOVE' })
    await post(teo, 'react', { id, reaction: 'LAUGH' })
    await post(lia, 'react', { id, reaction: 'YES' })
    expect(await reactions(lia)).toEqual({ mine: 'YES', theirs: 'LAUGH' })
    expect(await reactions(teo)).toEqual({ mine: 'LAUGH', theirs: 'YES' })
    await post(teo, 'react', { id, reaction: null })
    expect(await reactions(lia)).toEqual({ mine: 'YES', theirs: null })
    expect((await post(teo, 'react', { id, reaction: '<b>' })).status).toBe(400)
  })

  it('não alcança mensagem de outra órbita', async () => {
    await send(lia, 'daqui')
    const { id } = (await read(lia))[0]!
    const [eva] = (await people(1)) as [Member]
    const other = await linked(lia, eva)
    for (const who of [lia, eva])
      for (const [action, body] of [
        ['react', { id, reaction: 'LOVE' }],
        ['delete-message', { id }],
        ['report', { reason: 'OTHER', messages: [id] }],
      ] as const)
        expect((await who.orbit(other, action, { body })).status).not.toBe(200)
    expect((await read(teo))[0]).toMatchObject({ text: 'daqui', reactions: { theirs: null } })
  })
})

describe('cards', () => {
  it('um por match, sem hora nem autor, que muda de estado no mesmo lugar', async () => {
    const itemId = await makeMatch()
    await send(teo, 'depois do card')
    const card = async () => (await read(lia)).filter(({ kind }) => kind === 'MATCH')
    expect(await card()).toMatchObject([
      { seq: 1, mine: false, sentAt: null, item: { id: itemId, active: true } },
    ])
    await vote(teo, itemId, 'DISLIKE', { endMatch: true })
    expect(await card()).toMatchObject([{ seq: 1, item: { active: false } }])
    expect(await read(lia)).toHaveLength(2)
    await vote(teo, itemId, 'LIKE')
    expect(await card()).toMatchObject([{ seq: 1, item: { active: true } }])
    expect(await read(lia)).toHaveLength(2)
  })

  it('likes simultâneos criam um só card', async () => {
    const items = await makeItems(5)
    await Promise.all(items.flatMap(({ id }) => [vote(lia, id, 'LIKE'), vote(teo, id, 'LIKE')]))
    expect((await read(lia)).map(({ kind }) => kind)).toEqual(Array(5).fill('MATCH'))
  })

  it('cada mudança de plano entra com quem mudou, e as antigas deixam de valer', async () => {
    const itemId = await makeMatch()
    const revision = async () =>
      (await db.plan.findFirstOrThrow({ where: { match: { itemId } } })).revision
    await plan(lia, itemId, 2, null)
    // A mesma data de novo, como em um reenvio, não cria outro card.
    await plan(lia, itemId, 2, null)
    await plan(teo, itemId, 3, await revision())
    await post(teo, 'experience', { itemId, completed: true })
    await post(teo, 'experience', { itemId, completed: true })
    await post(lia, 'experience', { itemId, completed: false })
    const told = async () =>
      (await read(lia)).map(({ kind, mine, plan }) => [kind, mine, plan?.current])
    expect(await told()).toEqual([
      ['MATCH', false, undefined],
      ['PLAN_SET', true, false],
      ['PLAN_CHANGED', false, true],
      ['COMPLETED', false, undefined],
      ['REOPENED', true, undefined],
    ])
    await post(lia, 'cancel-plan', { itemId, revision: await revision() })
    expect((await told()).slice(-1)).toEqual([['PLAN_CANCELLED', true, false]])
    expect(JSON.stringify(await read(teo))).not.toContain('Sao_Paulo')
  })

  it('retirar o like com plano marcado não põe nada na conversa', async () => {
    const itemId = await makeMatch()
    await plan(lia, itemId, 2, null)
    const before = await unread(lia)
    await vote(teo, itemId, 'MAYBE', { endMatch: true, endPlan: true })
    expect((await read(lia)).map(({ kind }) => kind)).toEqual(['MATCH', 'PLAN_SET'])
    expect(await unread(lia)).toBe(before)
    expect((await read(lia))[1]).toMatchObject({
      plan: { current: false },
      item: { active: false },
    })
  })

  it('a migration dá card aos matches que já existiam, sem duplicar', async () => {
    const items = await makeItems(3)
    await db.match.createMany({
      data: items.map(({ id }, i) => ({
        orbitId: orbit,
        itemId: id,
        status: i ? ('ACTIVE' as const) : ('INACTIVE' as const),
        activatedAt: new Date(Date.now() - (3 - i) * DAY),
      })),
    })
    const folder = readdirSync('prisma/migrations').find((name) => name.endsWith('_chat'))!
    const sql = readFileSync(`prisma/migrations/${folder}/migration.sql`, 'utf8')
    const backfill = sql.slice(sql.indexOf('INSERT INTO "message"')).replace(/;\s*$/, '')
    await db.$executeRawUnsafe(`${backfill} WHERE "orbit_id" = '${orbit}'`)
    expect((await read(teo)).map(({ seq, item }) => [seq, item!.id, item!.active])).toEqual([
      [1, items[0]!.id, false],
      [2, items[1]!.id, true],
      [3, items[2]!.id, true],
    ])
    await vote(lia, items[0]!.id, 'LIKE')
    await vote(teo, items[0]!.id, 'LIKE')
    expect(await read(teo)).toHaveLength(3)
  })
})

describe('não lidas', () => {
  it('contam o que a outra pessoa fez, só para quem ainda não leu', async () => {
    const itemId = await makeMatch()
    expect([await unread(lia), await unread(teo)]).toEqual([0, 0])
    await send(teo, 'um')
    await send(teo, 'dois')
    await plan(teo, itemId, 2, null)
    expect([await unread(lia), await unread(teo)]).toEqual([3, 0])
    expect(await countUnread(lia.id)).toEqual(new Map([[orbit, 3]]))

    const [, one, two] = await read(lia)
    await post(teo, 'delete-message', { id: two!.id })
    expect(await unread(lia)).toBe(2)
    await post(lia, 'read', { seq: one!.seq })
    expect(await unread(lia)).toBe(1)
    // Não volta atrás nem pula para o que não existe.
    await post(lia, 'read', { seq: 1 })
    await post(lia, 'read', { seq: 9999 })
    expect(await unread(lia)).toBe(1)
    await post(lia, 'read', { seq: 4 })
    expect(await unread(lia)).toBe(0)
  })

  it('ler não muda nada do que a outra pessoa recebe', async () => {
    await send(teo, 'leu?')
    const everything = async () => [
      await read(teo),
      await unread(teo),
      (await teo.send(exportRoute, '/api/account/export', { method: 'GET' })).data.conversations,
    ]
    const before = await everything()
    await read(lia)
    await post(lia, 'read', { seq: 1 })
    expect(await everything()).toEqual(before)
  })
})

describe('denúncia e bloqueio', () => {
  it('copia só os trechos escolhidos, e apagar depois não desfaz a cópia', async () => {
    await send(teo, 'ofensa')
    await send(teo, 'conversa comum')
    await send(lia, 'minha')
    const [insult, , mine] = await read(lia)
    const report = (messages: string[]) => post(lia, 'report', { reason: 'HARASSMENT', messages })
    // Própria ou inexistente: nada é enviado.
    expect((await report([insult!.id, mine!.id])).data.code).toBe('EXCERPT_GONE')
    expect(await db.report.count({ where: { reporterId: lia.id } })).toBe(0)
    expect((await report([insult!.id, insult!.id])).status).toBe(200)
    await post(teo, 'delete-message', { id: insult!.id })
    expect(
      await db.report.findFirst({ where: { reporterId: lia.id }, include: { excerpts: true } }),
    ).toMatchObject({ excerpts: [{ text: 'ofensa' }] })
    expect((await report([insult!.id])).status).toBe(409)
    expect((await report(Array.from({ length: 11 }, () => crypto.randomUUID()))).status).toBe(400)
  })

  it('oferece só as mensagens da outra pessoa, e a escolhida mesmo se for antiga', async () => {
    for (let i = 0; i < 22; i++) await send(teo, `n ${i}`)
    await send(lia, 'minha')
    const first = (await read(lia)).find(({ text }) => text === 'n 0')!
    const access = await requireOrbitAccess(lia.id, orbit)
    expect(await getReportable(access)).toHaveLength(20)
    const offered = await getReportable(access, first.id)
    expect(offered.map(({ text }) => text).slice(0, 2)).toEqual(['n 0', 'n 2'])
    expect(offered.map(({ text }) => text)).not.toContain('minha')
  })

  it('depois do fim, por 30 dias, dá para denunciar e bloquear, e mais nada', async () => {
    await send(teo, 'ofensa antes de encerrar')
    const { id } = (await read(lia))[0]!
    // Com a órbita ativa, o caminho é outro.
    expect((await ended(lia, blockEndedRoute)).status).toBe(404)
    await teo.orbit(orbit, 'end')
    expect((await lia.orbit(orbit, 'messages', { method: 'GET' })).status).toBe(404)
    expect(await listEnded(lia.id)).toMatchObject([{ id: orbit, name: 'Lia', blocked: false }])

    const body = { reason: 'HARASSMENT', messages: [id] }
    expect((await ended(lia, reportEndedRoute, body)).data).toEqual({})
    expect((await ended(lia, blockEndedRoute)).status).toBe(200)
    expect(await listEnded(lia.id)).toMatchObject([{ blocked: true }])
    expect(await listEnded(teo.id)).toMatchObject([{ blocked: false }])
    expect(
      await db.report.findFirst({ where: { reporterId: lia.id }, include: { excerpts: true } }),
    ).toMatchObject({ reportedId: teo.id, excerpts: [{ text: 'ofensa antes de encerrar' }] })

    const [eva] = (await people(1)) as [Member]
    expect((await ended(eva, reportEndedRoute, body)).status).toBe(404)
    expect((await ended(new Member(), reportEndedRoute, body)).status).toBe(401)
    const foreign = await lia.send(
      (request) => reportEndedRoute(request, { params: Promise.resolve({ id: orbit }) }),
      '/api/ended/x/report',
      { body, headers: { origin: 'https://outro.example' } },
    )
    expect(foreign.status).toBe(403)

    await db.orbit.update({
      where: { id: orbit },
      data: { endedAt: new Date(Date.now() - 31 * DAY) },
    })
    expect((await ended(lia, reportEndedRoute, body)).status).toBe(404)
    expect(await listEnded(lia.id)).toEqual([])
  })
})

describe('dados', () => {
  const exportOf = async (who: Member) =>
    (await who.send(exportRoute, '/api/account/export', { method: 'GET' })).data

  it('a conversa inteira entra no arquivo, sem a hora do match nem ids internos', async () => {
    const itemId = await makeMatch()
    await send(lia, 'minha')
    await send(teo, 'dele')
    await plan(teo, itemId, 2, null)
    const { conversations } = await exportOf(lia)
    expect(conversations).toMatchObject([
      {
        orbitId: orbit,
        messages: [
          { kind: 'MATCH', from: 'orbitu' },
          { from: 'me', text: 'minha' },
          { from: 'other', text: 'dele' },
          { kind: 'PLAN_SET', from: 'other' },
        ],
      },
    ])
    expect(conversations[0].messages[0]).not.toHaveProperty('sentAt')
    expect(JSON.stringify(conversations)).not.toContain(teo.id)
  })

  it('quem exclui a conta some, e a conversa fica para quem ficou até a limpeza', async () => {
    await send(teo, 'escrita antes de sair')
    await send(lia, 'resposta')
    await db.$transaction((tx) => leaveEverything(tx, teo.id))
    expect((await exportOf(lia)).conversations).toMatchObject([
      { messages: [{ from: 'other', text: 'escrita antes de sair' }, { from: 'me' }] },
    ])
    expect(await listEnded(lia.id)).toEqual([])
    await db.$transaction((tx) => leaveEverything(tx, lia.id))
    expect(await db.message.count({ where: { orbitId: orbit } })).toBe(0)
  })
})
