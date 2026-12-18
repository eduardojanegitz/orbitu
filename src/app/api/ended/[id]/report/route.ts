import { copyExcerpts } from '@/modules/chat/excerpts'
import { endedRoute } from '@/modules/orbits/ended-route'
import { reportSchema } from '@/modules/orbits/rules'
import { otherMember, reportPerson } from '@/modules/orbits/safety'
import { readJson } from '@/platform/http'

export const POST = endedRoute(async (access, request) => {
  const input = await readJson(request, reportSchema)
  const excerpts = await copyExcerpts(access, input.messages)
  await reportPerson(access.userId, await otherMember(access), access.orbitId, input, excerpts)
})
