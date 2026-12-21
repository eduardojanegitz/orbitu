import { POST as enterRoute } from '@/app/api/admin/enter/route'
import type { Role } from '@/modules/staff/rules'
import { getDb } from '@/platform/db'
import { Member } from './member'
import { PASSWORD, totp } from './person'

export type Staffer = Member & { uri: string }

/** Conta com papéis e, se pedido, segundo fator ligado pelas rotas reais. */
export async function staffer(roles: Role[], { twoFactor = true } = {}) {
  const person = (await Member.create()) as Staffer
  if (twoFactor) {
    const { data } = await person.auth('/two-factor/enable', { password: PASSWORD })
    await person.auth('/two-factor/verify-totp', { code: totp(data.totpURI) })
    person.uri = data.totpURI
  }
  await getDb().staffRole.createMany({ data: roles.map((role) => ({ userId: person.id, role })) })
  return person
}

export const enter = (who: Member, code: string) =>
  who.send(enterRoute, '/api/admin/enter', { body: { code } })

/** Com papel e já passado pela porta do painel. */
export async function inside(roles: Role[]) {
  const person = await staffer(roles)
  await enter(person, totp(person.uri))
  return person
}
