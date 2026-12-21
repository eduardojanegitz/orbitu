import { staffRoute } from '@/modules/staff/access'
import { sync } from '@/modules/staff/catalog'

export const maxDuration = 60

export const POST = staffRoute('catalog', async (staff, _request, { id }) => {
  await sync(staff, id!)
})
