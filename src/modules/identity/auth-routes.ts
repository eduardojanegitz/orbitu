import { assertSameOrigin, HttpError, json } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { getAuth } from './auth'
import { findCurrentUser } from './current-user'

/**
 * Únicas rotas da biblioteca expostas, com os campos que cada resposta pode levar.
 * O resto responde 404: inclui ler tokens, listar sessões com segredo e confirmar e-mail sem senha.
 */
const ALLOWED: Record<string, readonly string[]> = {
  'POST /sign-up/email': [],
  'POST /sign-in/email': ['twoFactorRedirect'],
  'POST /sign-in/social': ['url'],
  'POST /sign-out': [],
  'POST /send-verification-email': [],
  'POST /request-password-reset': [],
  'POST /reset-password': [],
  'POST /change-password': [],
  'POST /revoke-other-sessions': [],
  'POST /two-factor/enable': ['totpURI', 'backupCodes'],
  'POST /two-factor/verify-totp': [],
  'POST /two-factor/verify-backup-code': [],
  'POST /two-factor/generate-backup-codes': ['backupCodes'],
  'POST /two-factor/disable': [],
}

// Sem isto, o login com e-mail desconhecido levava 20 ms a mais e denunciava quem tem conta.
const SAME_DURATION = new Set(['/sign-up/email', '/sign-in/email', '/request-password-reset'])
const MINIMUM_MS = 400

/**
 * O que pede senha ou código a quem já entrou. A biblioteca só limita por IP, e com uma sessão
 * roubada bastaria trocar de IP para continuar tentando (ADR 0043).
 */
const CHECKS: Record<string, 'password' | 'code'> = {
  '/change-password': 'password',
  '/two-factor/enable': 'password',
  '/two-factor/disable': 'password',
  '/two-factor/generate-backup-codes': 'password',
  '/two-factor/verify-totp': 'code',
  '/two-factor/verify-backup-code': 'code',
}

async function limitChecks(path: string, headers: Headers) {
  const kind = CHECKS[path]
  // Sem sessão, é a entrada em duas etapas, que tem limite próprio por conta.
  const user = kind && (await findCurrentUser(headers))
  if (!user) return
  const limit = { name: `check-${kind}`, max: 10, windowSeconds: 15 * 60 }
  if (!(await consumeLimit(limit, user.id))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function handleAuthRequest(request: Request) {
  const path = new URL(request.url).pathname.replace(/^\/api\/auth/, '')
  if (request.method === 'GET' && path === '/callback/google') {
    const response = await getAuth().handler(request)
    response.headers.set('Cache-Control', 'private, no-store')
    return response
  }
  const fields = ALLOWED[`${request.method} ${path}`]
  if (!fields) return json({ code: 'NOT_FOUND' }, { status: 404 })
  assertSameOrigin(request)
  await limitChecks(path, request.headers)
  const pause = SAME_DURATION.has(path) ? sleep(MINIMUM_MS) : undefined
  const response = await filterAuthResponse(await getAuth().handler(request), fields)
  await pause
  return response
}

/** Mantém cookies e status, e devolve só os campos previstos. */
export async function filterAuthResponse(response: Response, fields: readonly string[]) {
  const body: Record<string, unknown> = (await response.json().catch(() => null)) ?? {}
  const headers = new Headers()
  for (const cookie of response.headers.getSetCookie()) headers.append('Set-Cookie', cookie)
  const { status } = response
  if (status === 429) return json({ code: 'TOO_MANY_ATTEMPTS' }, { status, headers })
  if (!response.ok) return json({ code: body.code ?? 'UNEXPECTED' }, { status, headers })
  const allowed = fields.filter((field) => field in body).map((field) => [field, body[field]])
  return json(Object.fromEntries(allowed), { status, headers })
}
