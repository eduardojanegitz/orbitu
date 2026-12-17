import { orbitRoute } from '@/modules/orbits/orbit-route'
import { reportSchema } from '@/modules/orbits/rules'
import { otherMember, reportPerson } from '@/modules/orbits/safety'
import { readJson } from '@/platform/http'

export const POST = orbitRoute(async (access, request) => {
  const input = await readJson(request, reportSchema)
  await reportPerson(access.userId, await otherMember(access), access.orbitId, input)
})
