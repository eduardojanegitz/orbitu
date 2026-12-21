import { enterPanel, staffRoute } from '@/modules/staff/access'
import { codeSchema } from '@/modules/staff/rules'
import { readJson } from '@/platform/http'

export const POST = staffRoute(
  'panel',
  async (staff, request) => {
    const { code } = await readJson(request, codeSchema)
    await enterPanel(staff, code, request.headers)
  },
  { entry: true },
)
