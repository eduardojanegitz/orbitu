import type { Prisma } from '@/generated/prisma/client'
import { getDb } from '@/platform/db'
import { channelOf, isRealtimeOn, publishNotice } from '@/platform/realtime'
import { countUsage } from '@/platform/usage'

type Tx = Prisma.TransactionClient

const announced = new WeakSet<Tx>()

/**
 * Grava o aviso na transação da mudança (ADR 0004). Só para o que os dois já podem ver: voto,
 * favorito, leitura e match desfeito nunca passam por aqui.
 */
export async function announce(tx: Tx, orbitId: string, matchId?: string) {
  announced.add(tx)
  await tx.outboxEvent.create({
    data: { orbitId, matchId, kind: matchId ? 'MATCH_CHANGED' : 'CONVERSATION_CHANGED' },
  })
}

/**
 * Publicar a cada ação, mesmo sem aviso gravado, faria um voto secreto disparar um aviso antigo
 * que tivesse falhado.
 */
export const hasAnnounced = (tx: Tx) => announced.has(tx)

/**
 * Um aviso vale por todos os pendentes, porque não diz o que mudou. Órbita encerrada não publica
 * mais nada. Se falhar, continua pendente até a próxima mudança ou a tarefa diária.
 */
export async function publishPending(orbitId: string) {
  if (!isRealtimeOn()) return
  const db = getDb()
  const pending = await db.outboxEvent.findMany({
    where: { orbitId, publishedAt: null, orbit: { status: 'ACTIVE' } },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  })
  const last = pending.at(-1)
  if (!last) return
  try {
    await publishNotice(channelOf(orbitId), last.id)
  } catch (error) {
    await countUsage('LIVE_FAILED')
    throw error
  }
  await countUsage('LIVE_SENT')
  await db.outboxEvent.updateMany({
    where: { id: { in: pending.map(({ id }) => id) } },
    data: { publishedAt: new Date() },
  })
}

const BATCH = 100

/** Tarefa diária: o que falhou e ninguém mexeu depois. Devolve só contagens. */
export async function publishLate() {
  const count = { sent: 0, failed: 0 }
  if (!isRealtimeOn()) return count
  const late = await getDb().outboxEvent.findMany({
    where: { publishedAt: null, orbit: { status: 'ACTIVE' } },
    distinct: ['orbitId'],
    select: { orbitId: true },
    take: BATCH,
  })
  for (const { orbitId } of late) {
    try {
      await publishPending(orbitId)
      count.sent++
    } catch {
      count.failed++
    }
  }
  return count
}

const EVENT_DAYS = 7

/** Aviso antigo não serve a ninguém: quem reconecta busca o estado atual. */
export const purgeOldEvents = async (now = Date.now()) =>
  (
    await getDb().outboxEvent.deleteMany({
      where: { createdAt: { lt: new Date(now - EVENT_DAYS * 24 * 60 * 60 * 1000) } },
    })
  ).count
