import { deleteMessage } from '@/modules/chat/messages'
import { messageSchema } from '@/modules/chat/rules'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { readJson } from '@/platform/http'

export const POST = orbitRoute(async (access, request) =>
  deleteMessage(access, (await readJson(request, messageSchema)).id),
)
