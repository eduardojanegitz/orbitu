import { requireApiUser } from '@/modules/identity/current-user'
import { updatePreferences } from '@/modules/identity/profile'
import { preferencesSchema } from '@/modules/identity/rules'
import { handle, json, readJson } from '@/platform/http'

export const POST = (request: Request) =>
  handle(async () => {
    const input = await readJson(request, preferencesSchema)
    const user = await requireApiUser(request)
    await updatePreferences(user.id, input)
    return json({})
  })
