import { createHash } from 'node:crypto'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'

/**
 * Link que `npm run moderation -- data-link` cria a pedido de quem não consegue entrar, como uma conta
 * suspensa (ADR 0047). Quem atende não vê os dados: só a pessoa os baixa. Guarda só o hash do código.
 */
const identifier = (token: string) =>
  createHash('sha256').update(`data-link:${token}`).digest('base64url')

export async function requireDataLink(token: string) {
  const link = await getDb().verification.findFirst({
    where: { identifier: identifier(token), expiresAt: { gt: new Date() } },
    select: { value: true },
  })
  const user =
    link &&
    (await getDb().user.findUnique({
      where: { id: link.value },
      select: { id: true, email: true },
    }))
  if (!user) throw new HttpError(404, 'LINK_EXPIRED')
  return user
}
