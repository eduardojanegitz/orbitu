import { z } from 'zod'
import { requireApiUser } from '@/modules/identity/current-user'
import { inviteCookie } from '@/modules/orbits/invite-cookie'
import { openByCode, openByToken } from '@/modules/orbits/invites'
import { codeSchema } from '@/modules/orbits/rules'
import { handle, json, readJson } from '@/platform/http'

const input = z.union([
  z.strictObject({ token: z.string().min(1).max(100) }),
  z.strictObject({ code: codeSchema }),
])

/** Troca o link ou o código por um cookie que a página não consegue ler. Não aceita o convite. */
export const POST = (request: Request) =>
  handle(async () => {
    const body = await readJson(request, input)
    const token =
      'code' in body
        ? await openByCode(body.code, (await requireApiUser(request)).id)
        : await openByToken(body.token)
    return json({}, { headers: new Headers({ 'Set-Cookie': inviteCookie(token) }) })
  })
