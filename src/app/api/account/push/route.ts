import { requireApiUser } from '@/modules/identity/current-user'
import { removeDevice, saveDevice } from '@/modules/notifications/devices'
import { subscriptionSchema } from '@/modules/notifications/rules'
import { assertSameOrigin, handle, json, readJson } from '@/platform/http'

export const POST = (request: Request) =>
  handle(async () => {
    const device = await readJson(request, subscriptionSchema)
    await saveDevice(await requireApiUser(request), device)
    return json({})
  })

export const DELETE = (request: Request) =>
  handle(async () => {
    assertSameOrigin(request)
    await removeDevice(await requireApiUser(request, { outdated: true }))
    return json({})
  })
