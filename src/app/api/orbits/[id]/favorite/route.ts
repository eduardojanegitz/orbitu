import { setFavorite } from '@/modules/discovery/favorites'
import { favoriteSchema } from '@/modules/discovery/rules'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { readJson } from '@/platform/http'

export const POST = orbitRoute(async (access, request) =>
  setFavorite(access, await readJson(request, favoriteSchema)),
)
