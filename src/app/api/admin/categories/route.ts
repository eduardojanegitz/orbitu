import { staffRoute } from '@/modules/staff/access'
import { create } from '@/modules/staff/catalog'
import { categorySchema } from '@/modules/staff/rules'
import { json, readJson } from '@/platform/http'

export const POST = staffRoute('catalog', async (staff, request) =>
  json(await create(staff, (await readJson(request, categorySchema)).name)),
)
