import { staffRoute } from '@/modules/staff/access'
import { unblock } from '@/modules/staff/moderation'
import { unblockSchema } from '@/modules/staff/rules'
import { readJson } from '@/platform/http'

export const POST = staffRoute('moderate', async (staff, request, { id }) => {
  await unblock(staff, id!, await readJson(request, unblockSchema))
})
