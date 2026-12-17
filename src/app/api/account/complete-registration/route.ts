import { requireApiUser } from '@/modules/identity/current-user'
import { completeRegistration } from '@/modules/identity/registration'
import { agreementSchema, nameSchema } from '@/modules/identity/rules'
import { handle, json, readJson } from '@/platform/http'

const input = agreementSchema.extend({ name: nameSchema })

export const POST = (request: Request) =>
  handle(async () => {
    const { name } = await readJson(request, input)
    const user = await requireApiUser(request, { incomplete: true })
    await completeRegistration(user.id, name)
    return json({})
  })
