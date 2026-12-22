import type { z } from 'zod'
import { readEnv } from './env'
import { logError } from './log'
import { runInBackground } from './background'
import { countUsage } from './usage'

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code)
  }
}

export function json(body: unknown, init: { status?: number; headers?: Headers } = {}) {
  const headers = new Headers(init.headers)
  headers.set('Cache-Control', 'private, no-store')
  return Response.json(body, { status: init.status, headers })
}

export const clientIp = (headers?: Headers) =>
  headers?.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'

/** Recusa escrita vinda de outro site, mesmo que o navegador envie o cookie. */
export function assertSameOrigin(request: Request) {
  if (request.headers.get('origin') !== readEnv().APP_URL) throw new HttpError(403, 'FORBIDDEN')
}

export async function readJson<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  assertSameOrigin(request)
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    throw new HttpError(415, 'INVALID_INPUT')
  const result = schema.safeParse(await request.json().catch(() => undefined))
  if (!result.success) throw new HttpError(400, 'INVALID_INPUT')
  return result.data
}

/** Transforma erros conhecidos em resposta e esconde os demais. */
export async function handle(action: () => Promise<Response>) {
  try {
    return await action()
  } catch (error) {
    if (error instanceof HttpError) return json({ code: error.code }, { status: error.status })
    logError('erro não tratado na API', error)
    runInBackground(countUsage('API_ERROR'))
    return json({ code: 'UNEXPECTED' }, { status: 500 })
  }
}
