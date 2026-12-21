import { staffRoute } from '@/modules/staff/access'
import { move } from '@/modules/staff/catalog'
import { moveSchema } from '@/modules/staff/rules'
import { readJson } from '@/platform/http'

export const POST = staffRoute('catalog', async (staff, request, { id }) => {
  await move(staff, id!, (await readJson(request, moveSchema)).direction)
})
