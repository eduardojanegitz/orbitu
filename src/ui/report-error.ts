import { VERSION } from '@/platform/version'
import { kindOf, screenOf } from '@/platform/screens'

const MOST = 5
const told = new Set<string>()

/** Conta ao servidor que uma tela falhou: uma vez por tipo e tela, sem mensagem e sem ids. */
export function tellError(error: unknown) {
  const kind = kindOf(error)
  if (!kind) return
  const screen = screenOf(location.pathname)
  const key = `${kind} ${screen}`
  if (told.has(key) || told.size >= MOST) return
  told.add(key)
  // Sem cookie: o servidor não tem como saber de quem veio.
  fetch('/api/screen-errors', {
    method: 'POST',
    keepalive: true,
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind, screen, version: VERSION }),
  }).catch(() => {})
}

/** Extensão do navegador também gera erro na página: só contam os do nosso código. */
const isOurs = (error: unknown) =>
  error instanceof Error && !!error.stack?.includes(`${location.origin}/_next/`)

export function watchScreen() {
  addEventListener('error', ({ error }) => isOurs(error) && tellError(error))
  addEventListener('unhandledrejection', ({ reason }) => isOurs(reason) && tellError(reason))
}
