import type { z } from 'zod'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { isPushEndpoint, isPushOn } from '@/platform/push'
import type { subscriptionSchema } from './rules'

const CHANGES = { name: 'push', max: 30, windowSeconds: 60 * 60 }

type Holder = { id: string; sessionId: string }

/** Liga este aparelho à sessão aberta. Se outra conta o usava, ela deixa de receber nele. */
export async function saveDevice(
  { id, sessionId }: Holder,
  device: z.infer<typeof subscriptionSchema>,
) {
  if (!isPushOn()) throw new HttpError(503, 'PUSH_OFF')
  if (!isPushEndpoint(device.endpoint)) throw new HttpError(400, 'PUSH_UNSUPPORTED')
  if (!(await consumeLimit(CHANGES, id))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  const db = getDb()
  await db.$transaction([
    db.pushSubscription.deleteMany({
      where: { OR: [{ endpoint: device.endpoint }, { sessionId }] },
    }),
    db.pushSubscription.create({ data: { sessionId, ...device } }),
  ])
}

export const removeDevice = async ({ sessionId }: Holder) =>
  void (await getDb().pushSubscription.deleteMany({ where: { sessionId } }))

/** Para a tela saber se o que o navegador guarda é desta sessão, e não de quem saiu antes. */
export const getDeviceEndpoint = async ({ sessionId }: Holder) =>
  (await getDb().pushSubscription.findUnique({ where: { sessionId }, select: { endpoint: true } }))
    ?.endpoint ?? null

/** Só quando cada aparelho foi ativado. O endereço permitiria alcançá-lo. */
export const exportDevices = async (userId: string) => ({
  notificationDevices: await getDb().pushSubscription.findMany({
    where: { session: { userId } },
    select: { createdAt: true },
    orderBy: { createdAt: 'asc' },
  }),
})
