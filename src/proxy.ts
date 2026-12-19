import { NextResponse, type NextRequest } from 'next/server'

/** O navegador só fala com o Ably quando o tempo real está ligado. */
export function realtimeSources({
  ABLY_API_KEY,
  ABLY_TEST_PORT,
}: Record<string, string | undefined>) {
  if (!ABLY_API_KEY) return []
  if (ABLY_TEST_PORT)
    return [`http://localhost:${ABLY_TEST_PORT}`, `ws://localhost:${ABLY_TEST_PORT}`]
  return ['main.realtime.ably.net', '*.ably-realtime.com'].flatMap((host) => [
    `https://${host}`,
    `wss://${host}`,
  ])
}

export function buildCsp(nonce: string, isDev: boolean, connect: string[] = []): string {
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    `style-src 'self' ${isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    // Atributos style do React. Não permitem executar código.
    `style-src-attr 'unsafe-inline'`,
    // Imagens dos episódios vêm direto do TMDB, sem informar a página de origem.
    `img-src 'self' data: blob: https://image.tmdb.org`,
    `font-src 'self'`,
    ['connect-src', `'self'`, ...connect].join(' '),
    `worker-src 'self'`,
    `object-src 'none'`,
    `base-uri 'none'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
  ].join('; ')
}

export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID())
  const csp = buildCsp(nonce, process.env.NODE_ENV === 'development', realtimeSources(process.env))
  const headers = new Headers(request.headers)
  headers.set('x-nonce', nonce)
  // O Next lê a CSP da requisição para aplicar o nonce nos próprios scripts.
  headers.set('Content-Security-Policy', csp)
  const response = NextResponse.next({ request: { headers } })
  response.headers.set('Content-Security-Policy', csp)
  return response
}

export const config = {
  matcher: [{ source: '/((?!api|_next/static|_next/image|favicon.ico).*)' }],
}
