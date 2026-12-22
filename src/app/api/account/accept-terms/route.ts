import { requireApiUser } from '@/modules/identity/current-user'
import { acceptTerms } from '@/modules/identity/registration'
import { acceptSchema } from '@/modules/identity/rules'
import { handle, json, readJson } from '@/platform/http'

export const POST = (request: Request) =>
  handle(async () => {
    const { version } = await readJson(request, acceptSchema)
    const user = await requireApiUser(request, { outdated: true })
    await acceptTerms(user.id, version)
    return json({})
  })
