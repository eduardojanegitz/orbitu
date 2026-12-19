import { purgeExpiredAccess } from '@/modules/identity/deletion'
import { syncStale } from '@/modules/catalog/sync'
import { purgeOldOrbits } from '@/modules/orbits/departure'
import { publishLate, purgeOldEvents } from '@/modules/orbits/events'
import { scheduleLate } from '@/modules/planning/reminders'
import { requireCron } from '@/platform/cron'
import { handle, json } from '@/platform/http'
import { purgeExpiredLimits } from '@/platform/limits'

export const maxDuration = 60

/** Uma vez por dia (vercel.json). Só contagens na resposta, sem dado de ninguém. */
export const GET = (request: Request) =>
  handle(async () => {
    requireCron(request)
    return json({
      ...(await purgeOldOrbits()),
      ...(await purgeExpiredAccess()),
      events: await purgeOldEvents(),
      late: await publishLate(),
      reminders: await scheduleLate(),
      limits: await purgeExpiredLimits(),
      catalog: await syncStale(),
    })
  })
