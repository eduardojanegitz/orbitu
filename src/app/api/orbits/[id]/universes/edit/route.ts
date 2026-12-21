import { editUniverse } from '@/modules/catalog/orbit-universes'
import { editUniverseSchema } from '@/modules/catalog/orbit-rules'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { readJson } from '@/platform/http'

/** Só quem criou o universo muda nome, descrição e capa. */
export const POST = orbitRoute(async (access, request) => {
  await editUniverse(access, await readJson(request, editUniverseSchema))
})
