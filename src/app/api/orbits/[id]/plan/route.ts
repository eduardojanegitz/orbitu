import { orbitRoute } from '@/modules/orbits/orbit-route'
import { savePlan } from '@/modules/planning/plans'
import { planSchema } from '@/modules/planning/rules'
import { readJson } from '@/platform/http'

export const POST = orbitRoute(async (access, request) =>
  savePlan(access, await readJson(request, planSchema)),
)
