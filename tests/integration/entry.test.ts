import { randomInt } from 'node:crypto'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emailNotice, entryNotice, spotsTaken, takeSpot } from '@/modules/identity/entry'
import { getDb } from '@/platform/db'
import { emailsToday, sendEmail } from '@/platform/email'
import { backgroundDone } from '../support/background'
import { waitForMail } from '../support/mail'
import { Member } from '../support/member'
import { PASSWORD, Person } from '../support/person'

const exists = (person: Person) => getDb().user.count({ where: { email: person.email } })
const headersOf = (person: Person) => new Headers(person.headers())

/** Um dia só deste teste: os contadores de hoje são de todos os arquivos ao mesmo tempo. */
const someDay = () =>
  vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(1990, 0, randomInt(1, 9_000), 12) })

beforeEach(() => void vi.stubEnv('SIGNUP_MODE', 'invite'))
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})
afterAll(() => getDb().$disconnect())

/** Alguém com conta convida; a visita abre o link no próprio navegador, ainda sem conta. */
async function invited() {
  vi.stubEnv('SIGNUP_MODE', 'open')
  const host = await Member.create()
  const orbit = await host.createOrbit()
  const { token } = await host.inviteOf(orbit)
  vi.stubEnv('SIGNUP_MODE', 'invite')
  const open = async () => {
    const guest = new Member()
    expect((await guest.open({ token })).status).toBe(200)
    return guest
  }
  return { host, orbit, open }
}

async function google(person: Person) {
  const start = await person.auth('/sign-in/social', {
    provider: 'google',
    callbackURL: '/voce',
    errorCallbackURL: '/entrar',
  })
  const state = new URL(start.data.url).searchParams.get('state')
  const claims = { sub: person.email, email: person.email, email_verified: true, name: 'Téo' }
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
    Response.json({
      access_token: 'x',
      id_token: `${part({ alg: 'none' })}.${part(claims)}.x`,
      token_type: 'Bearer',
      expires_in: 3600,
      scope: 'openid email profile',
    }),
  )
  const back = await person.get(`/callback/google?code=abc&state=${state}`)
  vi.restoreAllMocks()
  return back.headers.get('location') ?? ''
}

describe('só com convite', () => {
  it('sem convite, nem senha nem Google criam conta', async () => {
    const [byPassword, byGoogle] = [new Person(), new Person()]
    expect(await byPassword.signUp()).toMatchObject({
      status: 403,
      data: { code: 'SIGNUP_INVITE_ONLY' },
    })
    expect(await google(byGoogle)).toContain('/entrar?error=SIGNUP_INVITE_ONLY')
    expect([await exists(byPassword), await exists(byGoogle)]).toEqual([0, 0])
  })

  it('vazio vale "só com convite"', async () => {
    vi.stubEnv('SIGNUP_MODE', '')
    expect((await new Person().signUp()).data.code).toBe('SIGNUP_INVITE_ONLY')
  })

  it('com o link aberto, os dois caminhos criam a conta', async () => {
    const { open } = await invited()
    const [byPassword, byGoogle] = [await open(), await open()]
    expect(await entryNotice(headersOf(byPassword))).toBeNull()
    expect((await byPassword.signUp()).status).toBe(200)
    expect(await google(byGoogle)).toMatch(/\/voce$/)
    expect([await exists(byPassword), await exists(byGoogle)]).toEqual([1, 1])
  })

  it('convite inventado, cancelado ou só dito pela página não serve', async () => {
    const { host, orbit, open } = await invited()
    const late = await open()
    await host.orbit(orbit, 'invite', { method: 'DELETE' })
    const forged = new Person()
    forged.cookies.set('orbitu_invite', 'inventado')
    for (const person of [late, forged]) {
      expect(await entryNotice(headersOf(person))).toBe('SIGNUP_INVITE_ONLY')
      expect((await person.signUp()).data.code).toBe('SIGNUP_INVITE_ONLY')
    }
    const { status } = await new Person().signUp(PASSWORD, { invite: 'x', mode: 'open' })
    expect(status).toBe(403)
  })

  it('um link vazado cria no máximo 3 contas, mesmo com pedidos simultâneos', async () => {
    const { open } = await invited()
    const guests = await Promise.all(Array.from({ length: 6 }, open))
    const replies = await Promise.all(guests.map((guest) => guest.signUp()))
    expect(replies.filter(({ status }) => status === 200)).toHaveLength(3)
    expect(await entryNotice(headersOf(guests[0]!))).toBe('SIGNUP_INVITE_ONLY')
  })

  it('quem já tem conta entra e recupera a senha sem convite', async () => {
    vi.stubEnv('SIGNUP_MODE', 'open')
    const lia = await new Person().register()
    vi.stubEnv('SIGNUP_MODE', 'invite')
    const browser = new Person(lia.email)
    expect((await browser.signIn()).status).toBe(200)
    expect(await google(new Person(lia.email))).toMatch(/\/voce$/)
    expect((await browser.auth('/request-password-reset', { email: lia.email })).status).toBe(200)
    await waitForMail(lia.email, /Crie uma senha/)
  })

  it('a recusa é igual para e-mail com e sem conta', async () => {
    vi.stubEnv('SIGNUP_MODE', 'open')
    const lia = await new Person().register()
    vi.stubEnv('SIGNUP_MODE', 'invite')
    const [known, unknown] = [await new Person(lia.email).signUp(), await new Person().signUp()]
    expect([known.status, known.text]).toEqual([unknown.status, unknown.text])
  })
})

describe('vagas do dia', () => {
  it('convidado usa a reserva, depois as gerais; sem vaga, ninguém entra', async () => {
    const { open } = await invited()
    const guest = headersOf(await open())
    vi.stubEnv('SIGNUP_MODE', 'open')
    vi.stubEnv('SIGNUP_DAILY_MAX', '2')
    someDay()
    const stranger = new Headers()
    expect(await takeSpot(guest)).toBeNull()
    expect(await takeSpot(stranger)).toBeNull()
    expect(await takeSpot(stranger)).toBeNull()
    expect(await takeSpot(stranger)).toBe('SIGNUP_FULL')
    expect(await entryNotice(stranger)).toBe('SIGNUP_FULL')
    expect(await entryNotice(guest)).toBeNull()
    expect(await spotsTaken()).toEqual({ taken: 3, total: 4 })
    expect(await takeSpot(guest)).toBeNull()
    expect(await entryNotice(guest)).toBe('SIGNUP_FULL')
    expect(await takeSpot(guest)).toBe('SIGNUP_FULL')
    expect(await spotsTaken()).toEqual({ taken: 4, total: 4 })
    vi.setSystemTime(Date.now() + 24 * 3600_000)
    expect(await entryNotice(stranger)).toBeNull()
  })

  it('pedidos simultâneos não passam do limite', async () => {
    vi.stubEnv('SIGNUP_MODE', 'open')
    vi.stubEnv('SIGNUP_DAILY_MAX', '5')
    someDay()
    const results = await Promise.all(Array.from({ length: 20 }, () => takeSpot(new Headers())))
    expect(results.filter((refused) => !refused)).toHaveLength(5)
  })

  it('sem vaga, senha e Google recusam, com e sem conta', async () => {
    vi.stubEnv('SIGNUP_MODE', 'open')
    const lia = await new Person().register()
    vi.stubEnv('SIGNUP_DAILY_MAX', '0')
    const fresh = new Person()
    const [known, unknown] = [await new Person(lia.email).signUp(), await fresh.signUp()]
    expect(unknown).toMatchObject({ status: 503, data: { code: 'SIGNUP_FULL' } })
    expect(known.text).toBe(unknown.text)
    expect(await google(fresh)).toContain('/entrar?error=SIGNUP_FULL')
    expect(await exists(fresh)).toBe(0)
    expect(await google(new Person(lia.email))).toMatch(/\/voce$/)
  })

  it('cadastro com dados inválidos não gasta vaga', async () => {
    vi.stubEnv('SIGNUP_MODE', 'open')
    someDay()
    expect((await new Person().signUp('curta')).status).toBe(400)
    expect((await new Person().signUp(PASSWORD, { ageConfirmed: false })).status).toBe(400)
    expect((await spotsTaken()).taken).toBe(0)
  })
})

describe('cota de e-mails', () => {
  const email = { to: 'cota@example.com', subject: 'x', text: 'x', html: 'x' }

  it('links param em 80% e os avisos de segurança continuam', async () => {
    vi.stubEnv('EMAIL_DAILY_MAX', '5')
    someDay()
    for (let i = 0; i < 3; i++) await sendEmail(email)
    expect(await emailNotice()).toBeNull()
    await sendEmail(email)
    expect(await emailNotice()).toBe('quota')
    await sendEmail(email)
    expect(await emailsToday()).toBe(5)
  })

  it('quem pede um link fica sabendo antes, com ou sem conta', async () => {
    vi.stubEnv('SIGNUP_MODE', 'open')
    const lia = await new Person().register()
    vi.stubEnv('EMAIL_DAILY_MAX', '0')
    for (const path of ['/request-password-reset', '/send-verification-email']) {
      const replies = await Promise.all(
        [lia.email, new Person().email].map((each) => new Person().auth(path, { email: each })),
      )
      for (const reply of replies)
        expect(reply).toMatchObject({ status: 503, text: '{"code":"EMAIL_QUOTA"}' })
    }
    const fresh = new Person()
    expect((await fresh.signUp()).data.code).toBe('EMAIL_QUOTA')
    expect(await exists(fresh)).toBe(0)
  })

  it('trocar a senha ainda avisa, mesmo sem cota para links', async () => {
    vi.stubEnv('SIGNUP_MODE', 'open')
    const lia = await new Person().register()
    vi.stubEnv('EMAIL_DAILY_MAX', '0')
    const changed = await lia.auth('/change-password', {
      currentPassword: PASSWORD,
      newPassword: 'outra senha bem comprida',
    })
    expect(changed.status).toBe(200)
    await waitForMail(lia.email, /senha do Orbitu mudou/)
  })

  it('pela Resend, a resposta vai para o endereço de contato', async () => {
    vi.stubEnv('EMAIL_TRANSPORT', 'resend')
    vi.stubEnv('RESEND_API_KEY', 'chave-de-teste')
    vi.stubEnv('EMAIL_FROM', 'Orbitu <conta@mail.example>')
    vi.stubEnv('EMAIL_REPLY_TO', 'contato@example.com')
    const sent = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ id: 'x' }))
    await sendEmail(email)
    expect(JSON.parse(String(sent.mock.calls[0]![1]!.body))).toEqual({
      from: 'Orbitu <conta@mail.example>',
      reply_to: 'contato@example.com',
      ...email,
    })
    await backgroundDone()
  })
})
