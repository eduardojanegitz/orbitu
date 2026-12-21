import { removeItem } from '@/modules/catalog/orbit-universes'
import { itemIdSchema } from '@/modules/catalog/orbit-rules'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { readJson } from '@/platform/http'

/** Só quem criou o item. A resposta é a mesma com ou sem voto. */
export const POST = orbitRoute(async (access, request) => {
  await removeItem(access, (await readJson(request, itemIdSchema)).itemId)
})
