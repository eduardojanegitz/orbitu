import { DurableObject } from 'cloudflare:workers'

type Env = {
  REMINDERS: DurableObjectNamespace<Reminder>
  /** Endereço do Orbitu, sem caminho. */
  APP_URL: string
  SCHEDULER_SECRET: string
}

const SECOND = 1000
const MINUTE = 60 * SECOND
/** Esperas entre tentativas. Cobrem uns 40 minutos de site fora do ar; depois, desiste. */
const WAITS = [2 * SECOND, 10 * SECOND, MINUTE, 5 * MINUTE, 15 * MINUTE, 20 * MINUTE]
const TIMEOUT = 20 * SECOND
const FARTHEST = 3 * 366 * 24 * 60 * MINUTE
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

/** Um despertador por código. Guarda só o código e a hora, e apaga tudo quando termina. */
export class Reminder extends DurableObject<Env> {
  async schedule(code: string, at: number) {
    await this.ctx.storage.put({ code, tries: 0 })
    await this.ctx.storage.setAlarm(at)
  }

  async alarm() {
    const { storage } = this.ctx
    const code = await storage.get<string>('code')
    if (!code) return
    const tries = (await storage.get<number>('tries')) ?? 0
    const wait = WAITS[tries]
    if ((await this.call(code)) || wait === undefined) return storage.deleteAll()
    await storage.put('tries', tries + 1)
    await storage.setAlarm(Date.now() + wait)
  }

  /** O Orbitu decide se o código ainda vale e quem é avisado. */
  private async call(code: string) {
    try {
      const response = await fetch(new URL('/api/reminders', this.env.APP_URL), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.env.SCHEDULER_SECRET}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code }),
        // Seguir um desvio entregaria o segredo a outro endereço.
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT),
      })
      await response.body?.cancel()
      return response.ok
    } catch {
      return false
    }
  }
}

async function allowed(request: Request, secret: string | undefined) {
  if (!secret) return false
  const digest = (text: string) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  const sent = request.headers.get('authorization') ?? ''
  return crypto.subtle.timingSafeEqual(await digest(sent), await digest(`Bearer ${secret}`))
}

const reply = (status: number) => new Response(null, { status })

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/reminders') return reply(404)
    if (request.method !== 'PUT') return reply(405)
    if (!(await allowed(request, env.SCHEDULER_SECRET))) return reply(401)
    const { code, at } = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>
    if (typeof code !== 'string' || !UUID.test(code)) return reply(400)
    if (!Number.isInteger(at) || (at as number) > Date.now() + FARTHEST) return reply(400)
    await env.REMINDERS.get(env.REMINDERS.idFromName(code)).schedule(code, at as number)
    return reply(204)
  },
} satisfies ExportedHandler<Env>
