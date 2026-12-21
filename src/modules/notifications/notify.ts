import { createHmac } from 'node:crypto'
import { createTranslator } from 'next-intl'
import type { Prisma } from '@/generated/prisma/client'
import type { Slot } from '@/generated/prisma/enums'
import messages from '@/i18n/messages/pt-BR.json'
import { getDb } from '@/platform/db'
import { readEnv } from '@/platform/env'
import { isPushOn, sendPush } from '@/platform/push'
import { countUsage } from '@/platform/usage'

type Tx = Prisma.TransactionClient
type Notice =
  | { category: 'matches' | 'messages'; to: Slot }
  /** Para os dois, e leva ao plano. */
  | { category: 'reminders'; itemId: string }

const noted = new WeakMap<Tx, Notice[]>()

/**
 * Anota, na transação da mudança, um aviso para a outra pessoa. Só para o que ela já pode ver:
 * voto, favorito, leitura, reação e match desfeito ou refeito nunca passam por aqui.
 */
export function notifyOther(tx: Tx, from: Slot, category: 'matches' | 'messages') {
  noted.set(tx, [...(noted.get(tx) ?? []), { to: from === 'A' ? 'B' : 'A', category }])
}

export const noticesOf = (tx: Tx) => noted.get(tx) ?? []

/** Junta os avisos da mesma tela no aparelho, sem dizer ao serviço de push de onde são. */
const topicOf = (url: string, sessionId: string) =>
  createHmac('sha256', readEnv().BETTER_AUTH_SECRET)
    .update(`push:${url}:${sessionId}`)
    .digest('base64url')
    .slice(0, 32)

const WANTS = {
  matches: { notifyMatches: true },
  messages: { notifyMessages: true },
  reminders: { notifyReminders: true },
} as const

/**
 * Depois do commit. Confere tudo na hora do envio: sessão aberta, categoria ligada e órbita ativa.
 * Mensagem, match e convite têm o mesmo texto e abrem a conversa. O lembrete diz que é um plano, sem
 * nome, título nem hora. O tamanho é sempre igual, para o serviço de push não distinguir os dois.
 */
export async function deliver(orbitId: string, notice: Notice) {
  if (!isPushOn()) return
  const db = getDb()
  const devices = await db.pushSubscription.findMany({
    where: {
      session: {
        expiresAt: { gt: new Date() },
        user: {
          ...WANTS[notice.category],
          memberships: {
            some: {
              orbitId,
              slot: 'to' in notice ? notice.to : undefined,
              orbit: { status: 'ACTIVE' },
            },
          },
        },
      },
    },
  })
  const t = createTranslator({ locale: 'pt-BR', messages, namespace: 'notifications.push' })
  const orbit = `/orbitas/${orbitId}`
  const payload =
    'itemId' in notice
      ? { title: t('title'), body: t('reminder'), url: `${orbit}/nossos/${notice.itemId}` }
      : { title: t('title'), body: t('body'), url: `${orbit}/chat` }
  const results = await Promise.all(
    devices.map(async (device) => {
      const result = await sendPush(device, payload, topicOf(payload.url, device.sessionId))
      const { sessionId, endpoint } = device
      if (result === 'gone')
        await db.pushSubscription.deleteMany({ where: { sessionId, endpoint } })
      return result
    }),
  )
  const failures = results.filter((result) => typeof result === 'object')
  await countUsage('PUSH_SENT', results.filter((result) => result === 'sent').length)
  await countUsage('PUSH_FAILED', failures.length)
  // Sem nova tentativa: um aviso repetido incomoda mais do que um perdido, e o contador continua.
  const failed = failures[0]
  if (failed) throw Object.assign(new Error('push'), failed)
}
