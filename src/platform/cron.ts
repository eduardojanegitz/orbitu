import { createHash, timingSafeEqual } from 'node:crypto'
import { readEnv } from './env'
import { HttpError } from './http'

const digest = (text: string) => createHash('sha256').update(text).digest()

/** A Vercel chama o cron com o segredo no cabeçalho. Sem segredo configurado, a rota não existe. */
export function requireCron(request: Request) {
  const secret = readEnv().CRON_SECRET
  if (!secret) throw new HttpError(404, 'NOT_FOUND')
  const sent = request.headers.get('authorization') ?? ''
  if (!timingSafeEqual(digest(sent), digest(`Bearer ${secret}`)))
    throw new HttpError(401, 'UNAUTHORIZED')
}
