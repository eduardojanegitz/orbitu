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

/**
 * Entrar só funciona no endereço de APP_URL. Quem chega por outro, como o antigo da Vercel, vai para
 * lá; o navegador leva junto o que vem depois de "#", então convites antigos continuam abrindo.
 */
export function movedTo(
  host: string | null,
  path: string,
  { VERCEL_ENV, APP_URL }: Record<string, string | undefined>,
) {
  if (VERCEL_ENV !== 'production' || !APP_URL || !host) return null
  const { origin, host: current } = new URL(APP_URL)
  return host.toLowerCase() === current ? null : origin + path
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const moved = movedTo(request.headers.get('host'), pathname + search, process.env)
  // Temporário: o navegador guardaria um permanente para sempre, mesmo se a configuração estivesse errada.
  if (moved) return NextResponse.redirect(moved, 307)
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
