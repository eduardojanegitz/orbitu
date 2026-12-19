import { z } from 'zod'
import { fireReminder } from '@/modules/planning/reminders'
import { handle, HttpError, json } from '@/platform/http'
import { requireScheduler } from '@/platform/scheduler'

const schema = z.strictObject({ code: z.uuid() })

/**
 * Chamada pelo agendador, não por navegador. A resposta é a mesma se o plano mudou, sumiu ou já foi
 * lembrado. Um erro faz o agendador tentar de novo.
 */
export const POST = (request: Request) =>
  handle(async () => {
    requireScheduler(request)
    const input = schema.safeParse(await request.json().catch(() => undefined))
    if (!input.success) throw new HttpError(400, 'INVALID_INPUT')
    await fireReminder(input.data.code)
    return json({})
  })
