import { HttpError } from '@/platform/http'
import { getAuth } from './auth'
import { filterAuthResponse } from './auth-routes'

const signIn = (email: string, password: string, headers: Headers) =>
  getAuth().api.signInEmail({ body: { email, password }, headers, asResponse: true })

/** Só para saber qual conta tentar. Quem valida a assinatura é a biblioteca, logo depois. */
function emailInToken(token: string): string {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString())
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
