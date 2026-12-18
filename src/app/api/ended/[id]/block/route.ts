import { endedRoute } from '@/modules/orbits/ended-route'
import { blockPerson, otherMember } from '@/modules/orbits/safety'

export const POST = endedRoute(async (access) =>
  blockPerson(access.userId, await otherMember(access)),
)
