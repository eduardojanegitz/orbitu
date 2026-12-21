import { staffRoute } from '@/modules/staff/access'
import { readExcerpts } from '@/modules/staff/moderation'
import { reasonSchema } from '@/modules/staff/rules'
import { json, readJson } from '@/platform/http'

export const POST = staffRoute('moderate', async (staff, request, { id }) => {
  const { reason } = await readJson(request, reasonSchema)
  return json(await readExcerpts(staff, id!, reason))
})
