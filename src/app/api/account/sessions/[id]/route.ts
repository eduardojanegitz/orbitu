import { requireApiUser } from '@/modules/identity/current-user'
import { endSession } from '@/modules/identity/sessions'
import { assertSameOrigin, handle, json } from '@/platform/http'

type Context = { params: Promise<{ id: string }> }

export const DELETE = (request: Request, { params }: Context) =>
  handle(async () => {
    assertSameOrigin(request)
    const user = await requireApiUser(request)
    await endSession(user.id, (await params).id)
    return json({})
  })
