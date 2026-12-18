import { voteSchema } from '@/modules/discovery/rules'
import { castVote } from '@/modules/discovery/votes'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { HttpError, json, readJson } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'

// Folgado para quem vota rápido; freia só automação.
const VOTES = { name: 'vote', max: 200, windowSeconds: 60 }

export const POST = orbitRoute(async (access, request) => {
  const input = await readJson(request, voteSchema)
  if (!(await consumeLimit(VOTES, access.userId))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  return json(await castVote(access, input))
})
