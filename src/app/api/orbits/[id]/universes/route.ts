import { createUniverse } from '@/modules/catalog/orbit-universes'
import { universeSchema } from '@/modules/catalog/orbit-rules'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { json, readJson } from '@/platform/http'

/** Universo novo da órbita. Entra na conversa como card, sem aviso no aparelho (ADR 0039). */
export const POST = orbitRoute(async (access, request) =>
  json(await createUniverse(access, await readJson(request, universeSchema))),
)
