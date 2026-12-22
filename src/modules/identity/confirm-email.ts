import { createHmac, timingSafeEqual } from 'node:crypto'
import { readEnv } from '@/platform/env'
import { HttpError } from '@/platform/http'
import { getAuth } from './auth'
import { filterAuthResponse } from './auth-routes'

const signIn = (email: string, password: string, headers: Headers) =>
  getAuth().api.signInEmail({ body: { email, password }, headers, asResponse: true })

/**
 * Diz qual conta tentar. A assinatura é conferida antes: sem isso, um código inventado com o e-mail
 * de qualquer pessoa testaria senhas aqui, fora do limite por IP da entrada (ADR 0043). O prazo
 * quem confere é a biblioteca, logo depois.
 */
function emailInToken(token: string): string {
  try {
    const [head, body, signature] = token.split('.') as [string, string, string]
    const expected = createHmac('sha256', readEnv().BETTER_AUTH_SECRET)
      .update(`${head}.${body}`)
      .digest()
    // Tamanhos diferentes lançam erro, e o destino é o mesmo.
    if (!timingSafeEqual(expected, Buffer.from(signature, 'base64url'))) throw new Error()
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString())
    if (typeof payload.email === 'string') return payload.email
  } catch {}
  throw new HttpError(400, 'INVALID_TOKEN')
}

/**
 * Confirma o e-mail e entra, mas só com a senha de quem se cadastrou. Sem isso, alguém
 * poderia cadastrar o endereço de outra pessoa, esperar que ela clicasse no link e
 * ficar com uma conta confirmada cuja senha só o invasor conhece.
 */
export async function confirmEmail(token: string, password: string, headers: Headers) {
  const email = emailInToken(token)
  const first = await signIn(email, password, headers)
  // 403 aqui significa: senha certa, e-mail ainda não confirmado.
  if (first.status !== 403) return filterAuthResponse(first, ['twoFactorRedirect'])
  try {
    await getAuth().api.verifyEmail({ query: { token } })
  } catch {
    throw new HttpError(400, 'INVALID_TOKEN')
  }
  return filterAuthResponse(await signIn(email, password, headers), ['twoFactorRedirect'])
}
