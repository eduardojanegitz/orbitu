import { envClient, syncUniverse } from '@/modules/catalog/sync'
import { requireCron } from '@/platform/cron'
import { getDb } from '@/platform/db'
import { handle, HttpError, json } from '@/platform/http'

// Buscar cerca de 250 episódios leva alguns segundos.
export const maxDuration = 60

/** Sincroniza agora todos os universos, mesmo em dia. Usado por `npm run catalog:sync`. */
export const POST = (request: Request) =>
  handle(async () => {
    requireCron(request)
    const client = envClient()
    if (!client) throw new HttpError(503, 'TMDB_NOT_CONFIGURED')
    const universes = await getDb().universe.findMany({
      where: { source: { not: 'ORBIT' } },
      select: { id: true, slug: true },
    })
    const results: Record<string, unknown> = {}
    for (const { id, slug } of universes) {
      const { created, updated, unchanged } = await syncUniverse(id, client)
      results[slug] = { created, updated, unchanged }
    }
    return json(results)
  })
