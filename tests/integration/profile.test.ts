import { afterAll, describe, expect, it } from 'vitest'
import { POST as preferencesRoute } from '@/app/api/account/preferences/route'
import { POST as profileRoute } from '@/app/api/account/profile/route'
import { POST as createOrbit } from '@/app/api/orbits/route'
import { GET as continueRoute } from '@/app/continuar/route'
import { findCurrentUser } from '@/modules/identity/current-user'
import { acceptInvite, getOpenInvite, previewInvite } from '@/modules/orbits/invites'
import { requireOrbitAccess } from '@/modules/orbits/access'
import { getOrbit, listOrbits } from '@/modules/orbits/orbits'
import { getDb } from '@/platform/db'
import { Person } from '../support/person'

afterAll(() => getDb().$disconnect())

const whoIs = async (person: Person) => (await findCurrentUser(new Headers(person.headers())))!
const profile = (person: Person, body: object, headers?: Record<string, string>) =>
  person.send(profileRoute, '/api/account/profile', { body, headers })
const preferences = (person: Person, body: object, headers?: Record<string, string>) =>
  person.send(preferencesRoute, '/api/account/preferences', { body, headers })
const goOn = async (person: Person, query = '') => {
  const { status, headers } = await person.send(continueRoute, `/continuar${query}`, {
    method: 'GET',
  })
  expect(status).toBe(303)
  return headers.get('location')!.replace('http://localhost:3000', '')
}

describe('perfil', () => {
  it('guarda nome e avatar só de quem está na sessão', async () => {
    const [lia, teo] = [await new Person().register(), await new Person().register()]
    const { id } = await whoIs(teo)
    expect(
      await profile(lia, { name: ' Lia Nova ', avatar: 'moon', id, userId: id }),
    ).toMatchObject({ status: 200, text: '{}' })
    expect(await whoIs(lia)).toMatchObject({ name: 'Lia Nova', avatar: 'moon' })
    expect(await whoIs(teo)).toMatchObject({ name: 'Lia', avatar: null })
    await profile(lia, { name: 'Lia', avatar: null })
    expect(await whoIs(lia)).toMatchObject({ name: 'Lia', avatar: null })
  })

  it.each([
    ['avatar desconhecido', { name: 'Lia', avatar: 'https://example.com/x.png' }],
    ['nome vazio', { name: ' ', avatar: null }],
    ['nome com direção invertida', { name: 'Lia‮gpj', avatar: null }],
    ['sem avatar', { name: 'Lia' }],
  ])('recusa %s', async (_case, body) => {
    const lia = await new Person().register()
    expect((await profile(lia, body)).status).toBe(400)
    expect(await whoIs(lia)).toMatchObject({ name: 'Lia', avatar: null })
  })

  it('o avatar chega a quem divide a órbita; as preferências, não', async () => {
    const [lia, teo] = [await new Person().register(), await new Person().register()]
    await profile(lia, { name: 'Lia', avatar: 'comet' })
    await preferences(lia, { theme: 'night', reduceMotion: true })
    const [a, b] = [await whoIs(lia), await whoIs(teo)]
    const { data } = await lia.send(createOrbit, '/api/orbits', {
      body: { type: 'FRIENDS', nickname: 'Téo' },
    })
    expect(await listOrbits(a.id)).toMatchObject([{ other: 'Téo', otherAvatar: null }])
    const access = await requireOrbitAccess(a.id, data.id)
    const invite = (await getOpenInvite(access))!
    const { id: inviteId } = (await previewInvite(invite.token, b.id))!
    await acceptInvite(invite.token, inviteId, b.id)
    const seen = await getOrbit(await requireOrbitAccess(b.id, data.id))
    expect(seen).toMatchObject({ other: 'Lia', otherAvatar: 'comet' })
    expect(Object.keys(seen).sort()).toEqual(
      ['activatedAt', 'active', 'id', 'other', 'otherAvatar', 'type'].sort(),
    )
  })
})

describe('preferências', () => {
  it('muda uma sem tocar na outra', async () => {
    const lia = await new Person().register()
    expect(await whoIs(lia)).toMatchObject({ theme: null, reduceMotion: null })
    await preferences(lia, { theme: 'night' })
    await preferences(lia, { reduceMotion: true })
    expect(await whoIs(lia)).toMatchObject({
      theme: 'night',
      reduceMotion: true,
      hideSpoilers: false,
    })
    await preferences(lia, { hideSpoilers: true })
    expect(await whoIs(lia)).toMatchObject({
      theme: 'night',
      reduceMotion: true,
      hideSpoilers: true,
    })
  })

  it('som e vibração começam desligados e mudam um de cada vez', async () => {
    const lia = await new Person().register()
    expect(await whoIs(lia)).toMatchObject({ sound: false, haptics: false })
    await preferences(lia, { sound: true })
    expect(await whoIs(lia)).toMatchObject({ sound: true, haptics: false })
    await preferences(lia, { haptics: true })
    await preferences(lia, { sound: false })
    expect(await whoIs(lia)).toMatchObject({ sound: false, haptics: true })
  })

  it.each([
    {},
    { theme: 'neon' },
    { reduceMotion: 'sim' },
    { hideSpoilers: 1 },
    { sound: 'on' },
    { haptics: null },
    { theme: 'day', name: 'Outro' },
  ])('recusa %j', async (body) => {
    const lia = await new Person().register()
    expect((await preferences(lia, body)).status).toBe(400)
    expect(await whoIs(lia)).toMatchObject({ name: 'Lia', theme: null, reduceMotion: null })
  })
})

it('perfil e preferências exigem sessão e a própria origem', async () => {
  const lia = await new Person().register()
  for (const [send, body] of [
    [profile, { name: 'Intruso', avatar: null }],
    [preferences, { theme: 'night' }],
  ] as const) {
    expect((await send(new Person(), body)).status).toBe(401)
    expect((await send(lia, body, { origin: 'https://malicioso.example' })).status).toBe(403)
  }
  expect(await whoIs(lia)).toMatchObject({ name: 'Lia', theme: null })
})

describe('destino depois de entrar', () => {
  it('conta nova vai ao treino; as outras, às órbitas', async () => {
    const lia = await new Person().register()
    expect(await goOn(lia, '?novo')).toBe('/treino')
    expect(await goOn(lia)).toBe('/orbitas')
    expect(await goOn(new Person())).toBe('/entrar')
  })

  it('leva as preferências da conta ao aparelho, e só as já escolhidas', async () => {
    const lia = await new Person().register()
    await goOn(lia)
    expect(lia.cookies.has('theme')).toBe(false)
    await preferences(lia, { theme: 'night' })
    await goOn(lia)
    expect(lia.cookies.get('theme')).toBe('night')
    expect(lia.cookies.has('motion')).toBe(false)
    await preferences(lia, { reduceMotion: true })
    await goOn(lia)
    expect(lia.cookies.get('motion')).toBe('reduce')
  })

  it('som e vibração sempre seguem a conta, para não herdar os de outra pessoa', async () => {
    const lia = await new Person().register()
    await goOn(lia)
    expect([lia.cookies.get('sound'), lia.cookies.get('haptics')]).toEqual(['off', 'off'])
    await preferences(lia, { sound: true, haptics: true })
    await goOn(lia)
    expect([lia.cookies.get('sound'), lia.cookies.get('haptics')]).toEqual(['on', 'on'])
  })
})
