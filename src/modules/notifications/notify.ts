import { createHmac } from 'node:crypto'
import { createTranslator } from 'next-intl'
import type { Prisma } from '@/generated/prisma/client'
import type { Slot } from '@/generated/prisma/enums'
import messages from '@/i18n/messages/pt-BR.json'
import { getDb } from '@/platform/db'
import { readEnv } from '@/platform/env'
import { isPushOn, sendPush } from '@/platform/push'

type Tx = Prisma.TransactionClient
type Category = 'matches' | 'messages'
type Notice = { to: Slot; category: Category }

const noted = new WeakMap<Tx, Notice[]>()

/**
 * Anota, na transação da mudança, um aviso para a outra pessoa. Só para o que ela já pode ver:
 * voto, favorito, leitura, reação e match desfeito ou refeito nunca passam por aqui.
 */
export function notifyOther(tx: Tx, from: Slot, category: Category) {
  noted.set(tx, [...(noted.get(tx) ?? []), { to: from === 'A' ? 'B' : 'A', category }])
}

export const noticesOf = (tx: Tx) => noted.get(tx) ?? []

/** Junta os avisos da mesma órbita no aparelho, sem dizer ao serviço de push que órbita é. */
const topicOf = (orbitId: string, sessionId: string) =>
  createHmac('sha256', readEnv().BETTER_AUTH_SECRET)
    .update(`push:${orbitId}:${sessionId}`)
    .digest('base64url')
    .slice(0, 32)

/**
 * Depois do commit. Confere tudo na hora do envio: sessão aberta, categoria ligada e órbita ativa.
 * O texto é o mesmo em qualquer caso, e todos abrem a conversa, para nem o tamanho variar.
 */
export async function deliver(orbitId: string, { to, category }: Notice) {
  if (!isPushOn()) return
  const db = getDb()
  const devices = await db.pushSubscription.findMany({
    where: {
      session: {
        expiresAt: { gt: new Date() },
        user: {
          ...(category === 'matches' ? { notifyMatches: true } : { notifyMessages: true }),
          memberships: { some: { orbitId, slot: to, orbit: { status: 'ACTIVE' } } },
        },
      },
    },
  })
  const t = createTranslator({ locale: 'pt-BR', messages, namespace: 'notifications.push' })
  const payload = { title: t('title'), body: t('body'), url: `/orbitas/${orbitId}/chat` }
  const results = await Promise.all(
    devices.map(async (device) => {
      const result = await sendPush(device, payload, topicOf(orbitId, device.sessionId))
      const { sessionId, endpoint } = device
      if (result === 'gone')
        await db.pushSubscription.deleteMany({ where: { sessionId, endpoint } })
      return result
    }),
  )
  // Sem nova tentativa: um aviso repetido incomoda mais do que um perdido, e o contador continua.
  const failed = results.find((result) => typeof result === 'object')
  if (failed) throw Object.assign(new Error('push'), failed)
}
