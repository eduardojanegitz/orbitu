import { orbitRoute } from '@/modules/orbits/orbit-route'
import { cancelPlan } from '@/modules/planning/plans'
import { cancelSchema } from '@/modules/planning/rules'
import { readJson } from '@/platform/http'

export const POST = orbitRoute(async (access, request) =>
  cancelPlan(access, await readJson(request, cancelSchema)),
)
