import { markMatchesSeen } from '@/modules/discovery/matches'
import { seenSchema } from '@/modules/discovery/rules'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { readJson } from '@/platform/http'

export const POST = orbitRoute(async (access, request) =>
  markMatchesSeen(access, (await readJson(request, seenSchema)).itemId),
)
