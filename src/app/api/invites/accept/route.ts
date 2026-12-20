import { z } from 'zod'
import { requireApiUser } from '@/modules/identity/current-user'
import { inviteCookie, readInviteCookie } from '@/modules/orbits/invite-cookie'
import { acceptInvite } from '@/modules/orbits/invites'
import { handle, json, readJson } from '@/platform/http'

const input = z.object({ inviteId: z.uuid() })

export const POST = (request: Request) =>
  handle(async () => {
    const { inviteId } = await readJson(request, input)
    const user = await requireApiUser(request)
    const accepted = await acceptInvite(readInviteCookie(request), inviteId, user.id)
    return json(accepted, { headers: new Headers({ 'Set-Cookie': inviteCookie('') }) })
  })
