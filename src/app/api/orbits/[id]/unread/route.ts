import { getUnread } from '@/modules/chat/unread'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { json } from '@/platform/http'

export const GET = orbitRoute(async (access) => json({ unread: await getUnread(access) }))
