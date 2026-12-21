import { removeUniverse } from '@/modules/catalog/orbit-universes'
import { universeIdSchema } from '@/modules/catalog/orbit-rules'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { readJson } from '@/platform/http'

/** Só quem criou. Leva os itens dos dois e entra na conversa como card. */
export const POST = orbitRoute(async (access, request) => {
  await removeUniverse(access, (await readJson(request, universeIdSchema)).universeId)
})
