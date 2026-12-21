import { staffRoute } from '@/modules/staff/access'
import { rename } from '@/modules/staff/catalog'
import { categorySchema } from '@/modules/staff/rules'
import { readJson } from '@/platform/http'

export const POST = staffRoute('catalog', async (staff, request, { id }) => {
  await rename(staff, id!, (await readJson(request, categorySchema)).name)
})
