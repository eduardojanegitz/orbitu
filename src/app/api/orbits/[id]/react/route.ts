import { react } from '@/modules/chat/messages'
import { reactSchema } from '@/modules/chat/rules'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { readJson } from '@/platform/http'

export const POST = orbitRoute(async (access, request) =>
  react(access, await readJson(request, reactSchema)),
)
