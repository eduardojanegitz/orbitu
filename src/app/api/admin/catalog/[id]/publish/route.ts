import { staffRoute } from '@/modules/staff/access'
import { publish } from '@/modules/staff/catalog'
import { publishSchema } from '@/modules/staff/rules'
import { readJson } from '@/platform/http'

export const POST = staffRoute('catalog', async (staff, request, { id }) => {
  await publish(staff, id!, (await readJson(request, publishSchema)).published)
})
