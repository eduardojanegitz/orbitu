import { getUnread } from '@/modules/chat/unread'
import { getNewMatches } from '@/modules/discovery/matches'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { json } from '@/platform/http'

/** Os contadores da barra: mensagens não lidas e matches novos, só de quem pergunta. */
export const GET = orbitRoute(async (access) => {
  const [unread, matches] = await Promise.all([getUnread(access), getNewMatches(access)])
  return json({ unread, matches })
})
