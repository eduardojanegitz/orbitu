import { moveItem } from '@/modules/catalog/orbit-universes'
import { moveSchema } from '@/modules/catalog/orbit-rules'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { readJson } from '@/platform/http'

/** Qualquer um dos dois muda a ordem. */
export const POST = orbitRoute(async (access, request) => {
  await moveItem(access, await readJson(request, moveSchema))
})
