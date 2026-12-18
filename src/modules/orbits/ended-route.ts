import { requireApiUser } from '@/modules/identity/current-user'
import { assertSameOrigin, handle, json } from '@/platform/http'
import { requireEndedAccess, type EndedAccess } from './safety'

type Context = { params: Promise<{ id: string }> }

/** Depois do fim, só se escreve: denunciar ou bloquear. Nenhuma rota daqui devolve dados. */
export const endedRoute =
  (action: (access: EndedAccess, request: Request) => Promise<void>) =>
  (request: Request, { params }: Context) =>
    handle(async () => {
      assertSameOrigin(request)
      const user = await requireApiUser(request)
      await action(await requireEndedAccess(user.id, (await params).id), request)
      return json({})
    })
