import { staffRoute } from '@/modules/staff/access'
import { assign } from '@/modules/staff/catalog'
import { assignSchema } from '@/modules/staff/rules'
import { readJson } from '@/platform/http'

export const POST = staffRoute('catalog', async (staff, request, { id }) => {
  await assign(staff, id!, await readJson(request, assignSchema))
})
