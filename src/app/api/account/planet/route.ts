import { requireApiUser } from '@/modules/identity/current-user'
import { changePlanet } from '@/modules/planet/planet'
import { planetSchema } from '@/modules/planet/rules'
import { handle, json, readJson } from '@/platform/http'

export const POST = (request: Request) =>
  handle(async () => {
    const input = await readJson(request, planetSchema)
    const user = await requireApiUser(request)
    await changePlanet(user.id, input)
    return json({})
  })
