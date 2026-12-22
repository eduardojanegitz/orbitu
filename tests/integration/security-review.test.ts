import { randomInt } from 'node:crypto'
import { afterAll, describe, expect, it } from 'vitest'
import { findCurrentUser } from '@/modules/identity/current-user'
import { getDb } from '@/platform/db'
import { spend } from '../support/limits'
import { Member } from '../support/member'
import { PASSWORD, Person, totp } from '../support/person'

// Cada teste repete um ataque encontrado na revisão da entrega 6.2 (ADR 0043).
const WRONG = 'senha errada demais'
const newAddress = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`

afterAll(() => getDb().$disconnect())

describe('confirmar o e-mail não é uma segunda porta de entrada', () => {
  const forged = (email: string) =>
    ['{"alg":"HS256"}', JSON.stringify({ email, exp: 9999999999 }), 'assinatura']
      .map((part) => Buffer.from(part).toString('base64url'))
      .join('.')

  it('um código inventado não testa a senha de ninguém', async () => {
    const owner = await new Person().register()
    const attacker = new Person()
    const right = await attacker.confirm(forged(owner.email), PASSWORD)
    const wrong = await attacker.confirm(forged(owner.email), WRONG)
    const nobody = await attacker.confirm(forged(new Person().email), WRONG)
    for (const { status, data } of [right, wrong, nobody])
      expect([status, data]).toEqual([400, { code: 'INVALID_TOKEN' }])
    expect(await findCurrentUser(new Headers(attacker.headers()))).toBeNull()
  })
})

describe('com uma sessão aberta, trocar de IP não dá mais tentativas', () => {
  it('de descobrir a senha', async () => {
    const lia = await new Person().register()
    const change = (currentPassword: string) => {
      lia.ip = newAddress()
      return lia.auth('/change-password', { currentPassword, newPassword: 'outra senha comprida' })
    }
    for (let i = 0; i < 10; i++) expect((await change(WRONG)).status).toBe(400)
    expect(await change(PASSWORD)).toMatchObject({
      status: 429,
      data: { code: 'TOO_MANY_ATTEMPTS' },
    })
    // O mesmo limite vale para as outras ações que pedem a senha.
    expect((await lia.auth('/two-factor/enable', { password: PASSWORD })).status).toBe(429)
  })

  it('de descobrir o código do autenticador', async () => {
    const lia = await new Person().register()
    const { data } = await lia.auth('/two-factor/enable', { password: PASSWORD })
    const verify = (code: string) => {
      lia.ip = newAddress()
      return lia.auth('/two-factor/verify-totp', { code })
    }
    expect((await verify(totp(data.totpURI))).status).toBe(200)
    for (let i = 0; i < 9; i++) expect((await verify('000000')).status).toBe(401)
    expect((await verify(totp(data.totpURI))).status).toBe(429)
  })
})

describe('uma conta não enche o banco sozinha', () => {
  it('há um teto diário de mudanças, que nunca impede de encerrar a órbita', async () => {
    const lia = await Member.create()
    const id = await lia.createOrbit()
    const create = () =>
      lia.orbit(id, 'universes', { body: { name: 'Filmes', description: '', cover: 'popcorn' } })
    expect((await create()).status).toBe(200)
    await spend('orbit-changes', lia.id, 3000)
    expect(await create()).toMatchObject({ status: 429, data: { code: 'TOO_MANY_ATTEMPTS' } })
    expect((await lia.orbit(id, 'invite', { method: 'DELETE' })).status).toBe(200)
    expect((await lia.orbit(id, 'end')).status).toBe(200)
  })
})
