import { renewSchema } from '@/modules/discovery/rules'
import { settleVotes } from '@/modules/discovery/votes'
import { cancelInvite, renewInvite } from '@/modules/orbits/invites'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { readJson } from '@/platform/http'

export const POST = orbitRoute(async (access, request) => {
  const { votes } = await readJson(request, renewSchema)
  await renewInvite(access, (tx) => settleVotes(tx, access.orbitId, votes))
})
export const DELETE = orbitRoute(cancelInvite)
