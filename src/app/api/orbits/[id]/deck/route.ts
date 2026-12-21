import { z } from 'zod'
import { currentUniverse } from '@/modules/catalog/choice'
import { getDeck } from '@/modules/discovery/deck'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { HttpError, json } from '@/platform/http'

const seasonSchema = z.coerce.number().int().min(1).max(100).optional()

export const GET = orbitRoute(async (access, request) => {
  const season = seasonSchema.safeParse(
    new URL(request.url).searchParams.get('season') ?? undefined,
  )
  if (!season.success) throw new HttpError(400, 'INVALID_INPUT')
  const universe = await currentUniverse(access)
  if (!universe) throw new HttpError(404, 'NOT_FOUND')
  return json(await getDeck(access, universe.id, season.data))
})
