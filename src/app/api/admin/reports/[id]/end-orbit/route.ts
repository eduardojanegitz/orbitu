import { staffRoute } from '@/modules/staff/access'
import { endReportedOrbit } from '@/modules/staff/moderation'
import { reasonSchema } from '@/modules/staff/rules'
import { readJson } from '@/platform/http'

export const POST = staffRoute('moderate', async (staff, request, { id }) => {
  await endReportedOrbit(staff, id!, (await readJson(request, reasonSchema)).reason)
})
