import { readSchema } from '@/modules/chat/rules'
import { markRead } from '@/modules/chat/unread'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { readJson } from '@/platform/http'

export const POST = orbitRoute(async (access, request) =>
  markRead(access, (await readJson(request, readSchema)).seq),
)
