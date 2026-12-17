import { readdirSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { POST as acceptRoute } from '@/app/api/invites/accept/route'
import { POST as blockInviterRoute } from '@/app/api/invites/block/route'
import { POST as declineRoute } from '@/app/api/invites/decline/route'
import { POST as openRoute } from '@/app/api/invites/open/route'
import { POST as reportInviterRoute } from '@/app/api/invites/report/route'
import { POST as createRoute } from '@/app/api/orbits/route'
import { findCurrentUser } from '@/modules/identity/current-user'
import { requireOrbitAccess } from '@/modules/orbits/access'
import { getOpenInvite, previewInvite } from '@/modules/orbits/invites'
import { getOrbit, listOrbits } from '@/modules/orbits/orbits'
import { formatCode } from '@/modules/orbits/rules'
import { getDb } from '@/platform/db'
import { Person } from '../support/person'

const db = getDb()
const UNAVAILABLE = { status: 404, data: { code: 'INVITE_UNAVAILABLE' } }
const NOT_FOUND = { status: 404, data: { code: 'NOT_FOUND' } }

/** Alguém com conta e as ações de órbita, sempre pelas rotas reais. */
class Member extends Person {
  id = ''
  static async create() {
    const person = new Member()
    await person.register()
    person.id = (await findCurrentUser(new Headers(person.headers())))!.id
    return person
  }
  async createOrbit(nickname = 'Apelido secreto') {
    const { status, data } = await this.send(createRoute, '/api/orbits', {
      body: { type: 'FRIENDS', nickname },
    })
    expect(status).toBe(200)
    return data.id as string
  }
  async orbit(id: string, action: string, { method = 'POST', body = {} as object } = {}) {
    const route = await import(`../../src/app/api/orbits/[id]/${action}/route.ts`)
    return this.send(
      (request) => route[method](request, { params: Promise.resolve({ id }) }),
      `/api/orbits/${id}/${action}`,
      { method, body },
    )
  }
  inviteOf = async (id: string) => (await getOpenInvite(await requireOrbitAccess(this.id, id)))!
  open = (body: object) => this.send(openRoute, '/api/invites/open', { body })
  preview = () => previewInvite(this.cookies.get('orbitu_invite'), this.id || undefined)
  accept = (inviteId: string) =>
    this.send(acceptRoute, '/api/invites/accept', { body: { inviteId } })
  decline = (inviteId: string) =>
    this.send(declineRoute, '/api/invites/decline', { body: { inviteId } })
  /** Abre o link e aceita o que aparece na tela. */
  async join(token: string) {
    const opened = await this.open({ token })
    if (opened.status !== 200) return opened
    return this.accept((await this.preview())!.id)
  }
}

const people = (count: number) => Promise.all(Array.from({ length: count }, () => Member.create()))

async function linked(a: Member, b: Member) {
  const id = await a.createOrbit()
  expect((await b.join((await a.inviteOf(id)).token)).status).toBe(200)
  return id
}

let lia: Member, teo: Member, eva: Member
beforeAll(async () => {
  ;[lia, teo, eva] = (await people(3)) as [Member, Member, Member]
}, 30_000)
afterAll(() => db.$disconnect())

describe('convite', () => {
  it('vai do link ao aceite, e só então a órbita é ativa', async () => {
    const [a, b] = (await people(2)) as [Member, Member]
    const id = await a.createOrbit('Meu bem')
    expect((await listOrbits(a.id))[0]).toMatchObject({ id, active: false, other: 'Meu bem' })
    const { token } = await a.inviteOf(id)
    expect(await b.open({ token })).toMatchObject({ status: 200, text: '{}' })
    const seen = (await b.preview())!
    // O apelido é particular e nada mais da órbita aparece.
    expect(seen).toEqual({ id: expect.any(String), host: 'Lia', type: 'FRIENDS', own: false })
    expect(await listOrbits(b.id)).toEqual([])
    expect(await b.accept(seen.id)).toMatchObject({ status: 200, data: { id } })
    expect(b.cookies.has('orbitu_invite')).toBe(false)
    for (const person of [a, b])
      expect(await listOrbits(person.id)).toMatchObject([{ id, active: true, other: 'Lia' }])
    expect((await db.orbit.findUniqueOrThrow({ where: { id } })).nickname).toBeNull()
  })

  it('guarda o convite em cookie que a página não lê', async () => {
    const { token } = await lia.inviteOf(await lia.createOrbit())
    const { headers } = await teo.open({ token })
    expect(headers.get('set-cookie')).toMatch(/Max-Age=86400; HttpOnly; SameSite=Lax/)
  })

  it('não deixa link, código nem apelido de órbita ativa no banco', async () => {
    const id = await lia.createOrbit()
    const { token, code } = await lia.inviteOf(id)
    const stored = JSON.stringify(await db.invite.findMany({ where: { orbitId: id } }))
    expect(stored).not.toContain(token)
    expect(stored).not.toContain(code)
    expect(Buffer.from(token, 'base64url')).toHaveLength(32)
  })

  it('aceita o código digitado de várias formas, só com conta', async () => {
    const { code } = await lia.inviteOf(await lia.createOrbit())
    expect((await new Member().open({ code })).status).toBe(401)
    for (const typed of [
      formatCode(code),
      code.toLowerCase(),
      ` ${code.slice(0, 4)} ${code.slice(4)}`,
    ])
      expect((await teo.open({ code: typed })).status).toBe(200)
  })

  it('limita tentativas de código a 10 por hora, mesmo simultâneas', async () => {
    const guesser = await Member.create()
    const tries = await Promise.all(
      Array.from({ length: 14 }, () => guesser.open({ code: '00000000' })),
    )
    expect(tries.filter(({ status }) => status === 404)).toHaveLength(10)
    expect(tries.filter(({ status }) => status === 429)).toHaveLength(4)
  })

  it('responde igual para inexistente, cancelado, substituído, recusado, usado e expirado', async () => {
    const tokenFor = async (spoil: (id: string, token: string) => Promise<unknown>) => {
      const id = await lia.createOrbit()
      const { token } = await lia.inviteOf(id)
      await spoil(id, token)
      return token
    }
    const guest = await Member.create()
    const tokens = [
      'nao-existe',
      await tokenFor((id) => lia.orbit(id, 'invite', { method: 'DELETE' })),
      await tokenFor((id) => lia.orbit(id, 'invite')),
      await tokenFor(async (_id, token) => {
        await eva.open({ token })
        expect((await eva.decline((await eva.preview())!.id)).status).toBe(200)
      }),
      await tokenFor(async (_id, token) => {
        expect((await guest.join(token)).status).toBe(200)
      }),
      await tokenFor((id) => lia.orbit(id, 'end')),
      await tokenFor((id) =>
        db.invite.updateMany({ where: { orbitId: id }, data: { expiresAt: new Date(0) } }),
      ),
    ]
    const answers = await Promise.all(tokens.map((token) => new Member().open({ token })))
    for (const { status, text } of answers)
      expect([status, text]).toEqual([404, '{"code":"INVITE_UNAVAILABLE"}'])
  })

  it('só aceita o convite que estava na tela', async () => {
    const first = await lia.inviteOf(await lia.createOrbit())
    const second = await eva.inviteOf(await eva.createOrbit())
    const guest = await Member.create()
    await guest.open({ token: first.token })
    const seen = (await guest.preview())!
    await guest.open({ token: second.token }) // outra aba
    expect(await guest.accept(seen.id)).toMatchObject(UNAVAILABLE)
    guest.cookies.delete('orbitu_invite')
    expect(await guest.accept(seen.id)).toMatchObject(UNAVAILABLE)
  })

  it('recusa autoconvite e segunda órbita com a mesma pessoa, sem gastar o convite', async () => {
    const [a, b] = (await people(2)) as [Member, Member]
    const own = await a.inviteOf(await a.createOrbit())
    expect(await a.join(own.token)).toMatchObject({ status: 409, data: { code: 'OWN_INVITE' } })
    await linked(a, b)
    const again = { status: 409, data: { code: 'ALREADY_LINKED' } }
    expect(await b.join(own.token)).toMatchObject(again)
    const reverse = await b.inviteOf(await b.createOrbit())
    expect(await a.join(reverse.token)).toMatchObject(again)
    expect((await eva.join(own.token)).status).toBe(200)
  })

  it('recusa sem conta, mas não aceita', async () => {
    const id = await lia.createOrbit()
    const visitor = new Member()
    await visitor.open({ token: (await lia.inviteOf(id)).token })
    const { id: inviteId } = (await visitor.preview())!
    expect((await visitor.accept(inviteId)).status).toBe(401)
    expect((await visitor.decline(inviteId)).status).toBe(200)
    expect(await getOpenInvite(await requireOrbitAccess(lia.id, id))).toBeNull()
  })
})

describe('disputas', () => {
  it('8 aceites simultâneos resultam em um', async () => {
    const crowd = await people(8)
    const id = await lia.createOrbit()
    const { token } = await lia.inviteOf(id)
    await Promise.all(crowd.map((person) => person.open({ token })))
    const { id: inviteId } = (await crowd[0]!.preview())!
    const answers = await Promise.all(crowd.map((person) => person.accept(inviteId)))
    expect(answers.filter(({ status }) => status === 200)).toHaveLength(1)
    expect(answers.filter(({ status }) => status === 404)).toHaveLength(7)
    expect(await db.orbitMember.count({ where: { orbitId: id } })).toBe(2)
  }, 30_000)

  it('convites cruzados aceitos juntos formam uma só órbita', async () => {
    for (let round = 0; round < 5; round++) {
      const [a, b] = (await people(2)) as [Member, Member]
      const fromA = await a.inviteOf(await a.createOrbit())
      const fromB = await b.inviteOf(await b.createOrbit())
      const answers = await Promise.all([a.join(fromB.token), b.join(fromA.token)])
      expect(answers.map(({ status }) => status).sort()).toEqual([200, 409])
      expect((await listOrbits(a.id)).filter((orbit) => orbit.active)).toHaveLength(1)
    }
  }, 60_000)

  it('bloqueio ou encerramento junto com o aceite nunca deixa órbita ativa', async () => {
    for (let round = 0; round < 8; round++) {
      const [a, b] = (await people(2)) as [Member, Member]
      // O bloqueio parte de um convite antigo, recusado, de A para B.
      await b.open({ token: (await a.inviteOf(await a.createOrbit())).token })
      const old = new Map(b.cookies)
      const id = await a.createOrbit()
      await b.open({ token: (await a.inviteOf(id)).token })
      const { id: inviteId } = (await b.preview())!
      const other = Object.assign(new Member(), { cookies: old, id: b.id })
      const rival =
        round % 2
          ? () => other.send(blockInviterRoute, '/api/invites/block', { body: {} })
          : () => a.orbit(id, 'end')
      const [, done] = await Promise.all([b.accept(inviteId), rival()])
      expect(done.status).toBe(200)
      expect((await listOrbits(b.id)).filter((orbit) => orbit.active)).toEqual([])
    }
  }, 90_000)

  it('renovações simultâneas deixam um único convite aberto', async () => {
    const id = await lia.createOrbit()
    const answers = await Promise.all(Array.from({ length: 6 }, () => lia.orbit(id, 'invite')))
    expect(answers.map(({ status }) => status)).toEqual(Array(6).fill(200))
    expect(await db.invite.count({ where: { orbitId: id, closedAt: null } })).toBe(1)
  })
})

describe('isolamento', () => {
  const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
  const routes = readdirSync('src/app/api/orbits/[id]', { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('route.ts'))
    .map((file) => file.replaceAll('\\', '/').replace('/route.ts', ''))

  it('estranho e ex-participante recebem o mesmo 404 em toda rota de órbita', async () => {
    const active = await linked(...((await people(2)) as [Member, Member]))
    const [a, b] = (await people(2)) as [Member, Member]
    const ended = await linked(a, b)
    expect((await b.orbit(ended, 'end')).status).toBe(200)
    expect(routes.length).toBeGreaterThanOrEqual(4)
    let checked = 0
    for (const route of routes) {
      const handlers = await import(`../../src/app/api/orbits/[id]/${route}/route.ts`)
      for (const method of METHODS.filter((name) => handlers[name])) {
        const call = (who: Member, id: string) =>
          who.orbit(id, route, { method, body: { reason: 'OTHER' } })
        for (const [who, id] of [
          [eva, active],
          [a, ended],
          [b, ended],
          [eva, crypto.randomUUID()],
          [eva, "x' OR 1=1"],
        ] as const)
          expect(await call(who, id), `${method} ${route}`).toMatchObject(NOT_FOUND)
        expect((await call(new Member(), active)).status).toBe(401)
        checked++
      }
    }
    expect(checked).toBeGreaterThanOrEqual(5)
    expect((await db.orbit.findUniqueOrThrow({ where: { id: active } })).status).toBe('ACTIVE')
    await expect(requireOrbitAccess(eva.id, active)).rejects.toMatchObject({ status: 404 })
  }, 30_000)

  it('recusa escrita vinda de outro site', async () => {
    const id = await lia.createOrbit()
    const route = await import('@/app/api/orbits/[id]/end/route')
    const forged = await lia.send(
      (request) => route.POST(request, { params: Promise.resolve({ id }) }),
      '/api/orbits/x/end',
      { headers: { origin: 'https://outro.example' }, body: {} },
    )
    expect(forged.status).toBe(403)
    expect(await getOrbit(await requireOrbitAccess(lia.id, id))).toBeTruthy()
  })

  it('órbitas da mesma pessoa não se misturam', async () => {
    const [a, b, c] = (await people(3)) as [Member, Member, Member]
    const withB = await linked(a, b)
    const withC = await linked(a, c)
    expect((await listOrbits(b.id)).map(({ id }) => id)).toEqual([withB])
    expect((await listOrbits(c.id)).map(({ id }) => id)).toEqual([withC])
    await b.orbit(withB, 'end')
    expect((await listOrbits(a.id)).map(({ id }) => id)).toEqual([withC])
  })
})

describe('bloqueio e denúncia', () => {
  it('bloquear encerra e impede convites nos dois sentidos, sem contar o motivo', async () => {
    const [a, b] = (await people(2)) as [Member, Member]
    const id = await linked(a, b)
    expect((await a.orbit(id, 'block')).status).toBe(200)
    expect(await listOrbits(b.id)).toEqual([])
    for (const [from, to] of [
      [a, b],
      [b, a],
    ] as const) {
      const { token, code } = await from.inviteOf(await from.createOrbit())
      expect(await to.open({ code })).toMatchObject(UNAVAILABLE)
      // Sem entrar na conta, o link abre; com a conta, a tela mostra o convite como indisponível.
      const { id: inviteId } = (await previewInvite(token))!
      await to.open({ token })
      expect(await to.preview()).toBeNull()
      expect(await to.accept(inviteId)).toMatchObject(UNAVAILABLE)
      // Quem convidou não percebe a tentativa: o convite segue aberto.
      expect(await previewInvite(token)).not.toBeNull()
    }
  })

  it('denuncia sem avisar nem mudar a órbita', async () => {
    const [a, b] = (await people(2)) as [Member, Member]
    const id = await linked(a, b)
    const before = JSON.stringify(await listOrbits(b.id))
    const body = { reason: 'HARASSMENT', details: '  mensagem  ' }
    expect((await a.orbit(id, 'report', { body })).status).toBe(200)
    expect(await db.report.findMany({ where: { reportedId: b.id } })).toMatchObject([
      { reporterId: a.id, orbitId: id, reason: 'HARASSMENT', details: 'mensagem' },
    ])
    expect(JSON.stringify(await listOrbits(b.id))).toBe(before)
    for (const bad of [{ reason: 'X' }, { reason: 'OTHER', details: 'a'.repeat(1001) }])
      expect((await a.orbit(id, 'report', { body: bad })).status).toBe(400)
  })

  it('quem recusou um convite pode denunciar e bloquear quem enviou', async () => {
    const [a, b] = (await people(2)) as [Member, Member]
    await b.open({ token: (await a.inviteOf(await a.createOrbit())).token })
    await b.decline((await b.preview())!.id)
    const body = { reason: 'IMPERSONATION' }
    const post = (who: Member, route: typeof blockInviterRoute, path: string) =>
      who.send(route, `/api/invites/${path}`, { body })
    expect((await post(b, reportInviterRoute, 'report')).status).toBe(200)
    expect((await post(b, blockInviterRoute, 'block')).status).toBe(200)
    expect((await post(b, blockInviterRoute, 'block')).status).toBe(200) // repetir não falha
    expect(await db.block.findMany({ where: { blockedId: a.id } })).toHaveLength(1)
    expect(await post(eva, blockInviterRoute, 'block')).toMatchObject({ status: 404 })
  })

  it('não registra nomes, códigos nem motivos nos logs', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const id = await lia.createOrbit('Apelido que não vaza')
    await lia.open({ code: 'ZZZZ-ZZZZ' })
    await lia.orbit(id, 'report', { body: { reason: 'OTHER', details: 'relato' } })
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/Apelido|ZZZZ|relato/)
    log.mockRestore()
  })
})

describe('garantias do banco', () => {
  it('recusa terceira pessoa, dois convites abertos, par repetido e estado incoerente', async () => {
    const [a, b] = (await people(2)) as [Member, Member]
    const active = await linked(a, b)
    const pending = await a.createOrbit()
    await expect(
      db.orbitMember.create({ data: { orbitId: active, slot: 'B', userId: eva.id } }),
    ).rejects.toThrow()
    await expect(
      db.invite.create({
        data: { orbitId: pending, tokenHash: 'x', codeHash: 'x', expiresAt: new Date() },
      }),
    ).rejects.toThrow()
    const { pairKey } = await db.orbit.findUniqueOrThrow({ where: { id: active } })
    for (const data of [
      { status: 'ACTIVE' as const, pairKey },
      { status: 'ACTIVE' as const },
      { status: 'ENDED' as const },
    ])
      await expect(db.orbit.update({ where: { id: pending }, data })).rejects.toThrow()
    await expect(db.block.create({ data: { blockerId: a.id, blockedId: a.id } })).rejects.toThrow()
  })
})
