import { requireApiUser } from '@/modules/identity/current-user'
import { updateProfile } from '@/modules/identity/profile'
import { profileSchema } from '@/modules/identity/rules'
import { handle, json, readJson } from '@/platform/http'

export const POST = (request: Request) =>
  handle(async () => {
    const input = await readJson(request, profileSchema)
    const user = await requireApiUser(request)
    await updateProfile(user.id, input)
    return json({})
  })
