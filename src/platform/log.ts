const EMAIL = /[^\s@"'<>]+@[^\s@"'<>]+/g
const LONG_TOKEN = /[\w-]{24,}(\.[\w-]+)*/g

const redact = (text: string) => text.replace(EMAIL, '[e-mail]').replace(LONG_TOKEN, '[token]')

/** Tipo, código e lugar do erro. A mensagem fica de fora. */
const describe = (error: unknown) => {
  const { code, digest } = (error ?? {}) as { code?: unknown; digest?: unknown }
  return {
    kind: error instanceof Error ? error.name : undefined,
    code: code ? String(code).slice(0, 40) : undefined,
    digest: digest ? String(digest).slice(0, 40) : undefined,
  }
}

/** Registra o evento e o tipo do erro. Mensagens de erro podem trazer dados pessoais e ficam de fora. */
export function logError(event: string, error?: unknown) {
  console.error(JSON.stringify({ level: 'error', event: redact(event), ...describe(error) }))
}

/**
 * O Next escreve no console o erro inteiro de uma página que falha, e a mensagem do Prisma repete
 * os valores da consulta. Aqui só passam o tipo, o código e as linhas do código em que ocorreu.
 */
export function guardConsole() {
  const write = console.error.bind(console)
  console.error = (...args: unknown[]) => {
    const error = args.find((arg) => arg instanceof Error)
    if (!error)
      return write(
        ...args.map((arg) =>
          typeof arg === 'string' && !arg.startsWith('{"level":') ? redact(arg) : arg,
        ),
      )
    const at = error.stack?.match(/^\s+at .+$/gm)?.map((line) => line.trim())
    write(JSON.stringify({ level: 'error', event: 'erro não tratado', ...describe(error), at }))
  }
}
