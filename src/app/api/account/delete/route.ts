import { z } from 'zod'
import { getAuth } from '@/modules/identity/auth'
import { requireApiUser } from '@/modules/identity/current-user'
import { deleteAccount } from '@/modules/identity/deletion'
import { handle, json, readJson } from '@/platform/http'

const schema = z.object({ password: z.string().max(200).optional() })

export const POST = (request: Request) =>
  handle(async () => {
    const { password } = await readJson(request, schema)
    const user = await requireApiUser(request, { outdated: true })
    await deleteAccount(user, password)
    // A sessão já foi apagada com a conta; o navegador também esquece o cookie.
    const { name, attributes } = (await getAuth().$context).authCookies.sessionToken
    const headers = new Headers()
    const flags = `Path=/; Max-Age=0; HttpOnly; SameSite=Lax${attributes.secure ? '; Secure' : ''}`
    headers.append('Set-Cookie', `${name}=; ${flags}`)
    return json({}, { headers })
  })
