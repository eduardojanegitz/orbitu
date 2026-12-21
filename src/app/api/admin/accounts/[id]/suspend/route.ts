import { staffRoute } from '@/modules/staff/access'
import { suspend } from '@/modules/staff/moderation'
import { suspendSchema } from '@/modules/staff/rules'
import { readJson } from '@/platform/http'

export const POST = staffRoute('moderate', async (staff, request, { id }) => {
  await suspend(staff, id!, await readJson(request, suspendSchema))
})
