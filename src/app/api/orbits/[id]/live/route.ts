import { orbitRoute } from '@/modules/orbits/orbit-route'
import { HttpError, json } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { channelOf, createToken, isRealtimeOn } from '@/platform/realtime'

const TOKENS = { name: 'live-token', max: 30, windowSeconds: 60 }

/** Token de leitura desta órbita. Encerrada, a rota responde 404 e ninguém renova. */
export const POST = orbitRoute(async ({ orbitId, userId }) => {
  if (!isRealtimeOn()) throw new HttpError(503, 'LIVE_OFF')
  if (!(await consumeLimit(TOKENS, userId))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  const channel = channelOf(orbitId)
  return json({ channel, token: createToken(channel, userId) })
})
