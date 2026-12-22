import { z } from 'zod'
import { clientIp, handle, HttpError, json, readJson } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { countScreenError } from '@/platform/screen-errors'

const HOUR = 60 * 60
const FROM_IP = { name: 'screen-error-ip', max: 20, windowSeconds: HOUR }
const TOTAL = { name: 'screen-error-total', max: 500, windowSeconds: HOUR }
const text = z.string().min(1).max(100)
const body = z.object({ kind: text, screen: text, version: text })

/** Aberta a quem não entrou: a tela de entrada também pode falhar. Não olha a sessão (ADR 0045). */
export const POST = (request: Request) =>
  handle(async () => {
    const report = await readJson(request, body)
    if (
      !(await consumeLimit(FROM_IP, clientIp(request.headers))) ||
      !(await consumeLimit(TOTAL, 'all'))
    )
      throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
    await countScreenError(report)
    return json({})
  })
