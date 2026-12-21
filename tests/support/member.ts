import { expect } from 'vitest'
import { POST as acceptRoute } from '@/app/api/invites/accept/route'
import { POST as declineRoute } from '@/app/api/invites/decline/route'
import { POST as openRoute } from '@/app/api/invites/open/route'
import { POST as createRoute } from '@/app/api/orbits/route'
import { findCurrentUser } from '@/modules/identity/current-user'
import { requireOrbitAccess } from '@/modules/orbits/access'
import { getOpenInvite, previewInvite } from '@/modules/orbits/invites'
import { Person } from './person'

// O import com variável do Vite só desce um nível; rotas como `universes/items` precisam do glob.
const ORBIT_ROUTES = import.meta.glob('../../src/app/api/orbits/*/**/route.ts')

/** Alguém com conta e as ações de órbita, sempre pelas rotas reais. */
export class Member extends Person {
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
    type Handler = (
      request: Request,
      context: { params: Promise<{ id: string }> },
    ) => Promise<Response>
    const load = ORBIT_ROUTES[`../../src/app/api/orbits/[id]/${action}/route.ts`]
    if (!load) throw new Error(`Rota de órbita inexistente: ${action}`)
    const handler = ((await load()) as Record<string, Handler>)[method]!
    return this.send(
      (request) => handler(request, { params: Promise.resolve({ id }) }),
      `/api/orbits/${id}/${action}`,
      { method, body: method === 'GET' ? undefined : body },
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

export const people = (count: number) =>
  Promise.all(Array.from({ length: count }, () => Member.create()))

export async function linked(a: Member, b: Member) {
  const id = await a.createOrbit()
  expect((await b.join((await a.inviteOf(id)).token)).status).toBe(200)
  return id
}
