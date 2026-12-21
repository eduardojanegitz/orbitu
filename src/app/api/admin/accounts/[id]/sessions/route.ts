import { staffRoute } from '@/modules/staff/access'
import { logoutAccount } from '@/modules/staff/moderation'
import { reasonSchema } from '@/modules/staff/rules'
import { readJson } from '@/platform/http'

export const POST = staffRoute('accounts', async (staff, request, { id }) => {
  await logoutAccount(staff, id!, (await readJson(request, reasonSchema)).reason)
})
