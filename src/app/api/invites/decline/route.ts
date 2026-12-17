import { z } from 'zod'
import { findCurrentUser } from '@/modules/identity/current-user'
import { readInviteCookie } from '@/modules/orbits/invite-cookie'
import { declineInvite } from '@/modules/orbits/invites'
import { handle, json, readJson } from '@/platform/http'

const input = z.object({ inviteId: z.uuid() })

/** O cookie continua: a tela seguinte ainda permite bloquear ou denunciar quem enviou. */
export const POST = (request: Request) =>
  handle(async () => {
    const { inviteId } = await readJson(request, input)
    const user = await findCurrentUser(request.headers)
    await declineInvite(readInviteCookie(request), inviteId, user?.id)
    return json({})
  })
