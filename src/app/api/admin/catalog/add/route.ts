import { staffRoute } from '@/modules/staff/access'
import { add } from '@/modules/staff/catalog'
import { addSchema } from '@/modules/staff/rules'
import { json, readJson } from '@/platform/http'

// Adicionar já sincroniza: até 500 itens cabem neste tempo (ADR 0038).
export const maxDuration = 60

export const POST = staffRoute('catalog', async (staff, request) =>
  json(await add(staff, await readJson(request, addSchema))),
)
