import { orbitRoute } from '@/modules/orbits/orbit-route'
import { setCompleted } from '@/modules/planning/plans'
import { experienceSchema } from '@/modules/planning/rules'
import { json, readJson } from '@/platform/http'

export const POST = orbitRoute(async (access, request) =>
  json(await setCompleted(access, await readJson(request, experienceSchema))),
)
