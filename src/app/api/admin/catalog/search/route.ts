import { staffRoute } from '@/modules/staff/access'
import { search } from '@/modules/staff/catalog'
import { searchSchema } from '@/modules/staff/rules'
import { json, readJson } from '@/platform/http'

export const maxDuration = 30

export const POST = staffRoute('catalog', async (_staff, request) =>
  json({ results: await search(await readJson(request, searchSchema)) }),
)
