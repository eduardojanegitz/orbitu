import { timingSafeEqual, createHash } from 'node:crypto'
import { readEnv } from './env'
import { HttpError } from './http'

/**
 * O agendador guarda um código aleatório e uma hora, e na hora devolve o código (ADR 0028). Não
 * sabe de que plano, órbita ou pessoa se trata.
 */
export const isSchedulerOn = () => !!readEnv().SCHEDULER_URL

const TIMEOUT_MS = 5000

export async function scheduleCall(code: string, at: Date) {
  const { SCHEDULER_URL, SCHEDULER_SECRET } = readEnv()
  const response = await fetch(new URL('/reminders', SCHEDULER_URL), {
    method: 'PUT',
    headers: { Authorization: `Bearer ${SCHEDULER_SECRET}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, at: at.getTime() }),
    redirect: 'error',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw Object.assign(new Error('agendador'), { code: String(response.status) })
}

const digest = (text: string) => createHash('sha256').update(text).digest()

/** A volta usa o mesmo segredo. Sem agendador configurado, a rota não existe. */
export function requireScheduler(request: Request) {
  const { SCHEDULER_URL, SCHEDULER_SECRET } = readEnv()
  if (!SCHEDULER_URL) throw new HttpError(404, 'NOT_FOUND')
  const sent = request.headers.get('authorization') ?? ''
  if (!timingSafeEqual(digest(sent), digest(`Bearer ${SCHEDULER_SECRET}`)))
    throw new HttpError(401, 'UNAUTHORIZED')
}
