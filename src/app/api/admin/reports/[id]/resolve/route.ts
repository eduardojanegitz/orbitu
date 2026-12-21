import { staffRoute } from '@/modules/staff/access'
import { resolve } from '@/modules/staff/moderation'
import { resolveSchema } from '@/modules/staff/rules'
import { readJson } from '@/platform/http'

export const POST = staffRoute('moderate', async (staff, request, { id }) => {
  await resolve(staff, id!, await readJson(request, resolveSchema))
})
