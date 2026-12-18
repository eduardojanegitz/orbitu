import { purgeExpiredAccess } from '@/modules/identity/deletion'
import { purgeOldOrbits } from '@/modules/orbits/departure'
import { requireCron } from '@/platform/cron'
import { handle, json } from '@/platform/http'
import { purgeExpiredLimits } from '@/platform/limits'

/** Uma vez por dia (vercel.json). Só contagens na resposta, sem dado de ninguém. */
export const GET = (request: Request) =>
  handle(async () => {
    requireCron(request)
    return json({
      ...(await purgeOldOrbits()),
      ...(await purgeExpiredAccess()),
      limits: await purgeExpiredLimits(),
    })
  })
