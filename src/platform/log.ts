const EMAIL = /[^\s@"'<>]+@[^\s@"'<>]+/g
const LONG_TOKEN = /[\w-]{24,}(\.[\w-]+)*/g

/** Registra o evento e o tipo do erro. Mensagens de erro podem trazer dados pessoais e ficam de fora. */
export function logError(event: string, error?: unknown) {
  const safe = event.replace(EMAIL, '[e-mail]').replace(LONG_TOKEN, '[token]')
  const kind = error instanceof Error ? error.name : undefined
  const code = (error as { code?: unknown } | undefined)?.code
  console.error(
    JSON.stringify({ level: 'error', event: safe, kind, code: code && String(code).slice(0, 40) }),
  )
}
