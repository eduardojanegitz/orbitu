import { requireApiUser } from '@/modules/identity/current-user'
import { readInviteCookie } from '@/modules/orbits/invite-cookie'
import { requireInviter } from '@/modules/orbits/invites'
import { reportSchema } from '@/modules/orbits/rules'
import { reportPerson } from '@/modules/orbits/safety'
import { handle, json, readJson } from '@/platform/http'

export const POST = (request: Request) =>
  handle(async () => {
    const input = await readJson(request, reportSchema)
    const user = await requireApiUser(request)
    const inviter = await requireInviter(readInviteCookie(request), user.id)
    await reportPerson(user.id, inviter.id, inviter.orbitId, input)
    return json({})
  })
