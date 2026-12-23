import { z } from 'zod'
import { currentUniverse } from '@/modules/catalog/choice'
import { GENRES } from '@/modules/catalog/tags'
import { getDeck } from '@/modules/discovery/deck'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { HttpError, json } from '@/platform/http'

const filterSchema = z.object({
  season: z.coerce.number().int().min(1).max(100).optional(),
  tag: z.enum(GENRES).optional(),
})

export const GET = orbitRoute(async (access, request) => {
  const asked = new URL(request.url).searchParams
  const filter = filterSchema.safeParse({
    season: asked.get('season') ?? undefined,
    tag: asked.get('tag') ?? undefined,
  })
  if (!filter.success) throw new HttpError(400, 'INVALID_INPUT')
  const universe = await currentUniverse(access)
  if (!universe) throw new HttpError(404, 'NOT_FOUND')
  return json(await getDeck(access, universe.id, filter.data))
})
