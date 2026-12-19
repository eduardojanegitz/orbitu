import { orbitRoute } from '@/modules/orbits/orbit-route'
import { drawSchema } from '@/modules/planning/rules'
import { drawMatch } from '@/modules/planning/surprise'
import { json, readJson } from '@/platform/http'

/** Não muda nada, mas cada resposta é um sorteio novo: por isso não é uma leitura. */
export const POST = orbitRoute(async (access, request) =>
  json(await drawMatch(access, await readJson(request, drawSchema))),
)
