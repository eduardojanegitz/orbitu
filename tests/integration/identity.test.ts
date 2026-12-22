import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import { DELETE } from '@/app/api/account/sessions/[id]/route'
import { findCurrentUser } from '@/modules/identity/current-user'
import { TERMS_VERSION } from '@/modules/identity/rules'
import { listSessions } from '@/modules/identity/sessions'
import { getDb } from '@/platform/db'
import { consumeLimit } from '@/platform/limits'
import { mailTo, tokenIn, waitForMail } from '../support/mail'
import { PASSWORD, Person, totp } from '../support/person'

const NEW_PASSWORD = 'outra senha bem comprida'
const WRONG = 'senha errada demais'
const whoIs = (person: Person) => findCurrentUser(new Headers(person.headers()))
const rowOf = (person: Person) =>
  getDb().user.findUniqueOrThrow({ where: { email: person.email }, include: { accounts: true } })

afterAll(() => getDb().$disconnect())
afterEach(() => vi.restoreAllMocks())

describe('cadastro', () => {
  it('cria a conta, confirma com a senha e entra', async () => {
    const lia = new Person()
    expect(await lia.signUp()).toMatchObject({ status: 200, text: '{}' })
    expect((await lia.signIn()).data.code).toBe('EMAIL_NOT_VERIFIED')
    const confirmed = await lia.confirm(tokenIn(await waitForMail(lia.email, /Confirme/)))
    expect(confirmed.status).toBe(200)
    expect(await whoIs(lia)).toMatchObject({ email: lia.email, registered: true, name: 'Lia' })
  })

  it.each([
    ['sem idade', { ageConfirmed: false }],
    ['sem termos', { termsAccepted: undefined }],
    ['nome vazio', { name: '   ' }],
    ['nome com direção invertida', { name: 'Lia‮gpj' }],
    ['senha curta', { password: 'onze letras' }],
  ])('recusa %s', async (_case, extra) => {
    const person = new Person()
    expect((await person.signUp(PASSWORD, extra)).status).toBe(400)
    expect(await getDb().user.count({ where: { email: person.email } })).toBe(0)
  })

  it('não deixa o cliente definir campos internos', async () => {
    for (const extra of [
      { emailVerified: true },
      { twoFactorEnabled: true },
      { termsVersion: 'x' },
      { id: 'escolhido' },
      { image: 'https://example.com/x.png' },
    ]) {
      const person = new Person()
      const { status } = await person.signUp(PASSWORD, extra)
      const row = await getDb().user.findUnique({ where: { email: person.email } })
      if (status !== 200) expect(row).toBeNull()
      else {
        expect(row).toMatchObject({
          emailVerified: false,
          twoFactorEnabled: false,
          termsVersion: TERMS_VERSION,
          image: null,
        })
        expect(row!.id).not.toBe('escolhido')
      }
    }
  })

  it('guarda a senha só como hash', async () => {
    const person = new Person()
    await person.signUp()
    expect(JSON.stringify(await rowOf(person))).not.toContain(PASSWORD)
  })
})

describe('não revela quem tem conta', () => {
  const shape = (r: Awaited<ReturnType<Person['auth']>>) => [
    r.status,
    r.text,
    r.headers.getSetCookie(),
  ]

  it('cadastro repetido responde igual e avisa só por e-mail', async () => {
    const owner = await new Person().register()
    const again = await new Person(owner.email).signUp(NEW_PASSWORD)
    expect(shape(again)).toEqual(shape(await new Person().signUp()))
    await waitForMail(owner.email, /já tem um cadastro/)
    expect((await new Person(owner.email).signIn(NEW_PASSWORD)).status).toBe(401)
  })

  it('login, recuperação e reenvio respondem igual com e sem conta', async () => {
    const owner = await new Person().register()
    const pairs = await Promise.all(
      [owner.email, new Person().email].map(async (email) => {
        const person = new Person(email)
        return [
          shape(await person.signIn(WRONG)),
          shape(await person.auth('/request-password-reset', { email })),
          shape(await person.auth('/send-verification-email', { email })),
        ]
      }),
    )
    expect(pairs[0]).toEqual(pairs[1])
  })
})

describe('pré-cadastro por invasor', () => {
  it('o link sozinho, ou com outra senha, não ativa a conta', async () => {
    const attacker = new Person()
    await attacker.signUp()
    const victim = new Person(attacker.email)
    const token = tokenIn(await waitForMail(victim.email, /Confirme/))
    expect((await victim.confirm(token, NEW_PASSWORD)).status).toBe(401)
    expect((await victim.get(`/verify-email?token=${token}`)).status).toBe(404)
    expect((await rowOf(victim)).emailVerified).toBe(false)
  })

  it('a dona recupera o endereço, expulsa o invasor e aceita os termos por conta própria', async () => {
    const attacker = new Person()
    await attacker.signUp()
    const victim = new Person(attacker.email)
    await victim.auth('/request-password-reset', { email: victim.email })
    const token = tokenIn(await waitForMail(victim.email, /Crie uma senha/))
    const reset = await victim.auth('/reset-password', { token, newPassword: NEW_PASSWORD })
    expect(reset.status).toBe(200)
    expect((await attacker.signIn()).status).toBe(401)
    expect((await victim.signIn(NEW_PASSWORD)).status).toBe(200)
    expect((await whoIs(victim))?.registered).toBe(false)
    expect((await victim.complete({ name: 'Ana', ageConfirmed: true })).status).toBe(400)
    await victim.complete({ name: 'Ana', ageConfirmed: true, termsAccepted: true })
    expect(await whoIs(victim)).toMatchObject({ registered: true, name: 'Ana' })
  })

  it('recusa link adulterado ou de outra conta', async () => {
    const [one, other] = [new Person(), new Person()]
    await Promise.all([one.signUp(), other.signUp()])
    const [head, , signature] = tokenIn(await waitForMail(one.email, /Confirme/)).split('.')
    const payload = Buffer.from(JSON.stringify({ email: other.email, exp: 9999999999 }))
    const forged = `${head}.${payload.toString('base64url')}.${signature}`
    expect((await other.confirm(forged)).data.code).toBe('INVALID_TOKEN')
    expect((await other.confirm('lixo')).data.code).toBe('INVALID_TOKEN')
    expect((await rowOf(other)).emailVerified).toBe(false)
  })
})

describe('tentativas', () => {
  it('bloqueia a sexta senha em um minuto, mesmo certa, e só para aquele IP', async () => {
    const owner = await new Person().register()
    const attacker = new Person(owner.email)
    for (let i = 0; i < 5; i++) expect((await attacker.signIn(WRONG)).status).toBe(401)
    const sixth = await attacker.signIn()
    expect(sixth).toMatchObject({ status: 429, data: { code: 'TOO_MANY_ATTEMPTS' } })
    expect((await new Person(owner.email).signIn()).status).toBe(200)
  })

  it('vinte tentativas simultâneas não furam o limite', async () => {
    const limit = { name: 'teste', max: 5, windowSeconds: 60 }
    const subject = crypto.randomUUID()
    const results = await Promise.all(
      Array.from({ length: 20 }, () => consumeLimit(limit, subject)),
    )
    expect(results.filter(Boolean)).toHaveLength(5)
  })

  it('a janela vencida libera de novo', async () => {
    const limit = { name: 'teste', max: 1, windowSeconds: 1 }
    const subject = crypto.randomUUID()
    expect(await consumeLimit(limit, subject)).toBe(true)
    expect(await consumeLimit(limit, subject)).toBe(false)
    await new Promise((resolve) => setTimeout(resolve, 1100))
    expect(await consumeLimit(limit, subject)).toBe(true)
  })

  it('envia no máximo 5 links por hora para o mesmo endereço, sem dizer nada', async () => {
    const owner = new Person()
    await owner.signUp()
    for (let i = 0; i < 7; i++) {
      const r = await new Person().auth('/request-password-reset', { email: owner.email })
      expect(r.status).toBe(200)
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
    expect(mailTo(owner.email)).toHaveLength(5)
  })
})

describe('recuperação e senha', () => {
  it('o link serve uma vez, encerra as sessões e avisa', async () => {
    const owner = await new Person().register()
    await new Person().auth('/request-password-reset', { email: owner.email })
    const token = tokenIn(await waitForMail(owner.email, /Crie uma senha/))
    const reset = () => new Person().auth('/reset-password', { token, newPassword: NEW_PASSWORD })
    const results = await Promise.all([reset(), reset()])
    expect(results.map((r) => r.status).sort()).toEqual([200, 400])
    expect(await whoIs(owner)).toBeNull()
    expect((await rowOf(owner)).termsAcceptedAt).not.toBeNull()
    await waitForMail(owner.email, /senha do Orbitu mudou/)
  })

  it('o banco não guarda o token de recuperação em texto puro', async () => {
    const owner = await new Person().register()
    await owner.auth('/request-password-reset', { email: owner.email })
    const token = tokenIn(await waitForMail(owner.email, /Crie uma senha/))
    const rows = await getDb().verification.findMany()
    expect(rows.length).toBeGreaterThan(0)
    expect(JSON.stringify(rows)).not.toContain(token)
  })

  it('trocar a senha exige a atual e encerra as outras sessões, mesmo se o cliente pedir que não', async () => {
    const phone = await new Person().register()
    const laptop = new Person(phone.email)
    await laptop.signIn()
    const change = (currentPassword: string) =>
      phone.auth('/change-password', {
        currentPassword,
        newPassword: NEW_PASSWORD,
        revokeOtherSessions: false,
      })
    expect((await change(WRONG)).data.code).toBe('INVALID_PASSWORD')
    expect(await whoIs(laptop)).not.toBeNull()
    expect((await change(PASSWORD)).status).toBe(200)
    expect(await whoIs(phone)).not.toBeNull()
    expect(await whoIs(laptop)).toBeNull()
    await waitForMail(phone.email, /senha do Orbitu mudou/)
  })
})

describe('sessões', () => {
  const end = (person: Person, id: string, headers?: Record<string, string>) =>
    person.send(
      (request) => DELETE(request, { params: Promise.resolve({ id }) }),
      `/api/account/sessions/${id}`,
      { method: 'DELETE', headers },
    )

  it('encerra a própria sessão e responde 404 para a de outra pessoa', async () => {
    const [lia, stranger] = await Promise.all([new Person().register(), new Person().register()])
    const { id, sessionId } = (await whoIs(lia))!
    expect((await end(stranger, sessionId)).status).toBe(404)
    expect((await end(stranger, 'nao-existe')).status).toBe(404)
    expect((await end(new Person(), sessionId)).status).toBe(401)
    expect(await listSessions(id)).toHaveLength(1)
    expect((await end(lia, sessionId)).status).toBe(200)
    expect(await whoIs(lia)).toBeNull()
  })

  it('recusa escrita vinda de outro site', async () => {
    const lia = await new Person().register()
    const { sessionId } = (await whoIs(lia))!
    const evil = { origin: 'https://evil.example' }
    expect((await end(lia, sessionId, evil)).status).toBe(403)
    expect((await lia.auth('/sign-out', {}, evil)).status).toBe(403)
    const login = { email: lia.email, password: PASSWORD }
    expect((await new Person().auth('/sign-in/email', login, evil)).status).toBe(403)
    expect(await whoIs(lia)).not.toBeNull()
  })

  it('sair invalida a sessão no servidor, não só o cookie', async () => {
    const lia = await new Person().register()
    const stolen = new Person(lia.email)
    stolen.cookies = new Map(lia.cookies)
    await lia.auth('/sign-out')
    expect(await whoIs(stolen)).toBeNull()
  })

  it('o cookie é HttpOnly e Lax, e nenhuma resposta leva o segredo da sessão', async () => {
    const lia = await new Person().register()
    const r = await lia.signIn()
    const cookie = r.headers.getSetCookie().find((line) => line.includes('session_token'))!
    expect(cookie).toMatch(/HttpOnly/)
    expect(cookie).toMatch(/SameSite=Lax/i)
    expect(r.text).toBe('{}')
    expect(r.headers.get('cache-control')).toBe('private, no-store')
  })
})

describe('segundo fator', () => {
  async function enable(person: Person) {
    const { data } = await person.auth('/two-factor/enable', { password: PASSWORD })
    await person.auth('/two-factor/verify-totp', { code: totp(data.totpURI) })
    return data as { totpURI: string; backupCodes: string[] }
  }

  it('só vale depois do primeiro código e passa a ser pedido na entrada', async () => {
    const lia = await new Person().register()
    expect((await lia.auth('/two-factor/enable', { password: WRONG })).status).toBe(400)
    await lia.auth('/two-factor/enable', { password: PASSWORD })
    expect((await whoIs(lia))?.twoFactorEnabled).toBe(false)
    const { totpURI } = await enable(lia)
    expect((await whoIs(lia))?.twoFactorEnabled).toBe(true)

    const phone = new Person(lia.email)
    expect((await phone.signIn()).data).toEqual({ twoFactorRedirect: true })
    expect(await whoIs(phone)).toBeNull()
    expect((await phone.auth('/two-factor/verify-totp', { code: '000000' })).status).toBe(401)
    expect((await phone.auth('/two-factor/verify-totp', { code: totp(totpURI) })).status).toBe(200)
    expect(await whoIs(phone)).not.toBeNull()
  })

  it('código reserva serve uma vez', async () => {
    const lia = await new Person().register()
    const { backupCodes } = await enable(lia)
    expect(new Set(backupCodes).size).toBe(10)
    expect(backupCodes[0]).toMatch(/^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/)
    const use = async () => {
      const phone = new Person(lia.email)
      await phone.signIn()
      return (await phone.auth('/two-factor/verify-backup-code', { code: backupCodes[0] })).status
    }
    expect(await use()).toBe(200)
    expect(await use()).toBe(401)
  })

  it('bloqueia a conta após 10 códigos errados, mesmo trocando de IP', async () => {
    const lia = await new Person().register()
    const { totpURI } = await enable(lia)
    for (let round = 0; round < 2; round++) {
      const attacker = new Person(lia.email)
      await attacker.signIn()
      for (let i = 0; i < 5; i++) await attacker.auth('/two-factor/verify-totp', { code: '000000' })
    }
    const last = new Person(lia.email)
    await last.signIn()
    expect((await last.auth('/two-factor/verify-totp', { code: totp(totpURI) })).status).toBe(429)
  })

  it('recuperar a senha não desliga o segundo fator', async () => {
    const lia = await new Person().register()
    await enable(lia)
    await lia.auth('/request-password-reset', { email: lia.email })
    const token = tokenIn(await waitForMail(lia.email, /Crie uma senha/))
    await lia.auth('/reset-password', { token, newPassword: NEW_PASSWORD })
    const phone = new Person(lia.email)
    expect((await phone.signIn(NEW_PASSWORD)).data).toEqual({ twoFactorRedirect: true })
  })

  it('desligar exige a senha e avisa por e-mail', async () => {
    const lia = await new Person().register()
    await enable(lia)
    expect((await lia.auth('/two-factor/disable', { password: WRONG })).status).toBe(400)
    await lia.auth('/two-factor/disable', { password: PASSWORD })
    expect((await whoIs(lia))?.twoFactorEnabled).toBe(false)
    await waitForMail(lia.email, /duas etapas desativada/)
  })

  it('o segredo e os códigos ficam cifrados no banco', async () => {
    const lia = await new Person().register()
    const { totpURI, backupCodes } = await enable(lia)
    const rows = JSON.stringify(await getDb().twoFactor.findMany())
    expect(rows).not.toContain(new URL(totpURI).searchParams.get('secret'))
    expect(rows).not.toContain(backupCodes[0])
  })
})

describe('Google', () => {
  /** Percorre o fluxo real, trocando só a resposta do servidor de tokens do Google. */
  async function google(person: Person, profile: object = {}) {
    const start = await person.auth('/sign-in/social', {
      provider: 'google',
      callbackURL: '/voce',
      errorCallbackURL: '/entrar',
    })
    const state = new URL(start.data.url).searchParams.get('state')
    const claims = {
      sub: person.email,
      email: person.email,
      email_verified: true,
      name: 'Téo',
      picture: 'https://example.com/foto.png',
      ...profile,
    }
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
    const body = {
      access_token: 'segredo-google',
      id_token: `${part({ alg: 'none' })}.${part(claims)}.x`,
      token_type: 'Bearer',
      expires_in: 3600,
      scope: 'openid email profile',
    }
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(body))
    const back = await person.get(`/callback/google?code=abc&state=${state}`)
    vi.restoreAllMocks()
    return back.headers.get('location') ?? ''
  }

  it('cria a conta sem foto nem tokens e exige idade e termos', async () => {
    const teo = new Person()
    expect(await google(teo)).toMatch(/\/voce$/)
    expect((await whoIs(teo))?.registered).toBe(false)
    const tokens = { providerId: 'google', accessToken: null, idToken: null }
    const row = await rowOf(teo)
    expect(row.image).toBeNull()
    expect(row.accounts[0]).toMatchObject(tokens)
    expect(await google(new Person(teo.email))).toMatch(/\/voce$/)
    expect((await rowOf(teo)).accounts[0]).toMatchObject(tokens)
  })

  it('vincula a uma conta confirmada com o mesmo e-mail', async () => {
    const lia = await new Person().register()
    expect(await google(new Person(lia.email))).toMatch(/\/voce$/)
    expect((await rowOf(lia)).accounts).toHaveLength(2)
  })

  it('não vincula quando o Google não confirmou o e-mail', async () => {
    const lia = await new Person().register()
    const attacker = new Person(lia.email)
    expect(await google(attacker, { email_verified: false })).toContain('/entrar?error=')
    expect(await whoIs(attacker)).toBeNull()
    expect((await rowOf(lia)).accounts).toHaveLength(1)
  })

  it('não entra em cadastro ainda não confirmado, que pode ser de um invasor', async () => {
    const attacker = new Person()
    await attacker.signUp()
    const victim = new Person(attacker.email)
    expect(await google(victim)).toContain('/entrar?error=account_not_linked')
    expect(await whoIs(victim)).toBeNull()
  })

  it('recusa destino em outro site e retorno sem o cookie de origem', async () => {
    const person = new Person()
    const social = (callbackURL: string) =>
      person.auth('/sign-in/social', { provider: 'google', callbackURL })
    expect((await social('https://evil.example')).status).toBe(403)
    const state = new URL((await social('/voce')).data.url).searchParams.get('state')
    const stranger = new Person()
    const back = await stranger.get(`/callback/google?code=abc&state=${state}`)
    expect(back.headers.get('location')).toContain('error=')
    expect(stranger.cookies.size).toBe(0)
  })
})

it('rotas da biblioteca fora da lista respondem 404', async () => {
  const lia = await new Person().register()
  for (const path of ['/get-session', '/list-sessions', '/list-accounts', '/reset-password/x'])
    expect((await lia.get(path)).status).toBe(404)
  for (const path of [
    '/get-access-token',
    '/update-user',
    '/change-email',
    '/delete-user',
    '/link-social',
    '/unlink-account',
    '/two-factor/get-totp-uri',
  ])
    expect((await lia.auth(path)).status).toBe(404)
})

it('os logs não levam e-mail, senha nem token', async () => {
  const lines: string[] = []
  for (const level of ['log', 'info', 'warn', 'error'] as const)
    vi.spyOn(console, level).mockImplementation((...args) => {
      lines.push(args.map(String).join(' '))
    })
  const lia = await new Person().register()
  await new Person(lia.email).signUp()
  await new Person(lia.email).signIn(WRONG)
  await lia.auth('/request-password-reset', { email: lia.email })
  const token = tokenIn(await waitForMail(lia.email, /Crie uma senha/))
  await lia.auth('/reset-password', { token: 'x'.repeat(24), newPassword: NEW_PASSWORD })
  const output = lines.join('\n')
  for (const secret of [lia.email, PASSWORD, WRONG, token]) expect(output).not.toContain(secret)
})
