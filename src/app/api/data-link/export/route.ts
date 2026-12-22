import { requireDataLink } from '@/modules/identity/data-link'
import { exportAccount } from '@/modules/identity/export'
import { dataLinkSchema } from '@/modules/identity/rules'
import { handle, json, readJson } from '@/platform/http'

/** POST, e não GET: o código não pode ir no endereço, que fica em registros. */
export const POST = (request: Request) =>
  handle(async () => {
    const { token } = await readJson(request, dataLinkSchema)
    const { id } = await requireDataLink(token)
    return json(await exportAccount(id))
  })
