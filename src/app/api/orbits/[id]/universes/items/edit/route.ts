import { editItem } from '@/modules/catalog/orbit-universes'
import { editItemSchema } from '@/modules/catalog/orbit-rules'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { readJson } from '@/platform/http'

/** Só quem criou o item. Os votos ficam. */
export const POST = orbitRoute(async (access, request) => {
  await editItem(access, await readJson(request, editItemSchema))
})
