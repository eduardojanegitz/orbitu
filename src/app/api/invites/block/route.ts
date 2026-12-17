import { requireApiUser } from '@/modules/identity/current-user'
import { readInviteCookie } from '@/modules/orbits/invite-cookie'
import { requireInviter } from '@/modules/orbits/invites'
import { blockPerson } from '@/modules/orbits/safety'
import { assertSameOrigin, handle, json } from '@/platform/http'

export const POST = (request: Request) =>
  handle(async () => {
    assertSameOrigin(request)
    const user = await requireApiUser(request)
    const inviter = await requireInviter(readInviteCookie(request), user.id)
    await blockPerson(user.id, inviter.id)
    return json({})
  })
