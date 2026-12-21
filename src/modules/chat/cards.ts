import type { MessageKind } from '@/generated/prisma/enums'
import type { Prisma } from '@/generated/prisma/client'
import type { OrbitAccess, Tx } from '@/modules/orbits/access'
import { notifyOther } from '@/modules/notifications/notify'
import { announce } from '@/modules/orbits/events'

type NewMessage = Omit<Prisma.MessageUncheckedCreateInput, 'orbitId' | 'seq'>

/**
 * Sempre com a órbita travada: é a trava que dá a cada mensagem uma posição única. `quiet` entra
 * na conversa sem aviso no aparelho.
 */
export async function append(tx: Tx, orbitId: string, message: NewMessage, quiet = false) {
  const { _max } = await tx.message.aggregate({ where: { orbitId }, _max: { seq: true } })
  await announce(tx, orbitId)
  // O card de match não tem autor: quem cuida do aviso dele é o voto que o criou.
  if (message.slot && !quiet) notifyOther(tx, message.slot, 'messages')
  return tx.message.create({ data: { ...message, orbitId, seq: (_max.seq ?? 0) + 1 } })
}

/** Um por match, para sempre: refeito, o mesmo card volta ao normal, no mesmo lugar. */
export async function addMatchCard(tx: Tx, orbitId: string, matchId: string) {
  if (await tx.message.count({ where: { matchId, kind: 'MATCH' } })) return
  await append(tx, orbitId, { kind: 'MATCH', matchId })
}

/** Cada mudança de plano entra na conversa, com quem mudou (regra 21). */
export const addPlanCard = (
  tx: Tx,
  { orbitId, slot }: OrbitAccess,
  matchId: string,
  kind: Exclude<MessageKind, 'TEXT' | 'MATCH' | 'UNIVERSE_CREATED' | 'UNIVERSE_REMOVED'>,
  planAt?: Date,
) => append(tx, orbitId, { kind, slot, matchId, planAt })

/** Universo da órbita criado ou apagado, com o nome daquele momento. Sem aviso no aparelho. */
export const addUniverseCard = (
  tx: Tx,
  { orbitId, slot }: OrbitAccess,
  kind: 'UNIVERSE_CREATED' | 'UNIVERSE_REMOVED',
  name: string,
) => append(tx, orbitId, { kind, slot, text: name }, true)
