import { z } from 'zod'
import { chooseUniverse } from '@/modules/catalog/choice'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { readJson } from '@/platform/http'

const schema = z.object({ universeId: z.uuid() })

/** Guarda a escolha da própria pessoa. A outra não recebe aviso nem percebe. */
export const POST = orbitRoute(async (access, request) => {
  await chooseUniverse(access, (await readJson(request, schema)).universeId)
})
