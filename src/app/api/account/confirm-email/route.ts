import { z } from 'zod'
import { confirmEmail } from '@/modules/identity/confirm-email'
import { handle, readJson } from '@/platform/http'

const input = z.object({ token: z.string().max(2000), password: z.string().min(1).max(128) })

export const POST = (request: Request) =>
  handle(async () => {
    const { token, password } = await readJson(request, input)
    return confirmEmail(token, password, request.headers)
  })
