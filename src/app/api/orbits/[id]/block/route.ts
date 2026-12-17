import { orbitRoute } from '@/modules/orbits/orbit-route'
import { blockPerson, otherMember } from '@/modules/orbits/safety'

export const POST = orbitRoute(async (access) =>
  blockPerson(access.userId, await otherMember(access)),
)
