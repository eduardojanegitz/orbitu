import { requireApiUser } from '@/modules/identity/current-user'
import { assertSameOrigin, handle, json } from '@/platform/http'
import { requireOrbitAccess, type OrbitAccess } from './access'

type Context = { params: Promise<{ id: string }> }

/**
 * Toda rota em `/api/orbits/[id]` nasce daqui: origem, sessão e participação antes de agir.
 * Só uma `Response` explícita leva dados: o retorno de uma função do domínio não vaza por engano.
 */
export const orbitRoute =
  (action: (access: OrbitAccess, request: Request) => Promise<unknown>) =>
  (request: Request, { params }: Context) =>
    handle(async () => {
      // O navegador não manda a origem em leitura do próprio site, e leitura não muda nada.
      if (request.method !== 'GET') assertSameOrigin(request)
      const user = await requireApiUser(request)
      const result = await action(await requireOrbitAccess(user.id, (await params).id), request)
      return result instanceof Response ? result : json({})
    })
