import { requireDataLink } from '@/modules/identity/data-link'
import { removeAccount } from '@/modules/identity/deletion'
import { dataLinkSchema } from '@/modules/identity/rules'
import { handle, json, readJson } from '@/platform/http'

export const POST = (request: Request) =>
  handle(async () => {
    const { token } = await readJson(request, dataLinkSchema)
    await removeAccount(await requireDataLink(token))
    return json({})
  })
