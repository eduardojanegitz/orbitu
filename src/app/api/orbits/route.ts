import { requireApiUser } from '@/modules/identity/current-user'
import { createOrbit } from '@/modules/orbits/orbits'
import { orbitSchema } from '@/modules/orbits/rules'
import { handle, json, readJson } from '@/platform/http'

export const POST = (request: Request) =>
  handle(async () => {
    const input = await readJson(request, orbitSchema)
    const user = await requireApiUser(request)
    return json({ id: await createOrbit(user.id, input) })
  })
