import { staffRoute } from '@/modules/staff/access'
import { changeRole } from '@/modules/staff/manage'
import { roleChangeSchema } from '@/modules/staff/rules'
import { readJson } from '@/platform/http'

export const POST = staffRoute('manageRoles', async (staff, request) => {
  await changeRole(staff, await readJson(request, roleChangeSchema))
})
