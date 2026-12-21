import { staffRoute } from '@/modules/staff/access'
import { findAccount } from '@/modules/staff/moderation'
import { findSchema } from '@/modules/staff/rules'
import { json, readJson } from '@/platform/http'

export const POST = staffRoute('accounts', async (staff, request) =>
  json(await findAccount(staff, (await readJson(request, findSchema)).email)),
)
