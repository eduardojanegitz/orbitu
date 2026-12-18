import { envClient, syncUniverse, UNIVERSES, type UniverseSlug } from '@/modules/catalog/sync'
import { requireCron } from '@/platform/cron'
import { handle, HttpError, json } from '@/platform/http'

// Buscar cerca de 250 episódios leva alguns segundos.
export const maxDuration = 60

/** Sincroniza agora, mesmo que esteja em dia. Usado por `npm run catalog:sync`. */
export const POST = (request: Request) =>
  handle(async () => {
    requireCron(request)
    const client = envClient()
    if (!client) throw new HttpError(503, 'TMDB_NOT_CONFIGURED')
    const results: Record<string, unknown> = {}
    for (const slug of Object.keys(UNIVERSES) as UniverseSlug[]) {
      const { created, updated, unchanged } = await syncUniverse(slug, client)
      results[slug] = { created, updated, unchanged }
    }
    return json(results)
  })
