import { addItem } from '@/modules/catalog/orbit-universes'
import { itemSchema } from '@/modules/catalog/orbit-rules'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { json, readJson } from '@/platform/http'

/** Os dois adicionam. Item novo não avisa ninguém: aparece quando a outra pessoa volta à tela. */
export const POST = orbitRoute(async (access, request) =>
  json(await addItem(access, await readJson(request, itemSchema))),
)
