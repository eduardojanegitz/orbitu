import { cancelInvite, renewInvite } from '@/modules/orbits/invites'
import { orbitRoute } from '@/modules/orbits/orbit-route'

export const POST = orbitRoute(renewInvite)
export const DELETE = orbitRoute(cancelInvite)
