import { z } from 'zod'
import type { Prisma } from '@/generated/prisma/client'
import type { OrbitStatus, Slot } from '@/generated/prisma/enums'
import { getDb } from '@/platform/db'
import { deliver, noticesOf } from '@/modules/notifications/notify'
import { runInBackground } from '@/platform/background'
import { HttpError } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { hasAnnounced, publishPending } from './events'

declare const proof: unique symbol

/** Só `requireOrbitAccess` cria este valor: o TypeScript acusa quem esquecer a verificação. */
export type OrbitAccess = {
  readonly orbitId: string
  readonly userId: string
  readonly slot: Slot
  readonly [proof]: true
}

export type Tx = Prisma.TransactionClient

const notFound = () => new HttpError(404, 'NOT_FOUND')

async function findMembership(db: Tx, userId: string, orbitId: string) {
  const member = await db.orbitMember.findUnique({
    where: { orbitId_userId: { orbitId, userId }, orbit: { status: { not: 'ENDED' } } },
    select: { slot: true },
  })
  // Inexistente, encerrada e de outras pessoas: a mesma resposta.
  if (!member) throw notFound()
  return member
}

/** `userId` vem da sessão (`requireApiUser` ou `requirePageUser`), nunca da requisição. */
export async function requireOrbitAccess(userId: string, orbitId: string): Promise<OrbitAccess> {
  if (!z.uuid().safeParse(orbitId).success) throw notFound()
  const { slot } = await findMembership(getDb(), userId, orbitId)
  return { orbitId, userId, slot } as OrbitAccess
}

/** Trava a linha da órbita, que põe em fila aceite, encerramento e, na Fase 02, votos (ADR 0003). */
export async function lockOrbit(tx: Tx, orbitId: string): Promise<OrbitStatus | undefined> {
  const [row] = await tx.$queryRaw<{ status: OrbitStatus }[]>`
    SELECT status::text AS status FROM orbit WHERE id = ${orbitId}::uuid FOR UPDATE`
  return row?.status
}

/**
 * Teto diário por pessoa, muito acima do uso normal: impede que uma conta sozinha encha o banco
 * gratuito e derrube o site para todos (ADR 0043).
 */
const CHANGES = { name: 'orbit-changes', max: 3000, windowSeconds: 24 * 60 * 60 }

/**
 * Única forma de mudar uma órbita por quem participa dela. Confere a participação de novo depois
 * da trava, porque a órbita pode ter sido encerrada nesse intervalo. Se a mudança gravou um aviso,
 * ele sai depois do commit e da resposta. `always` ignora o teto diário: sair nunca é recusado.
 */
export async function changeOrbit<T>(
  { orbitId, userId }: OrbitAccess,
  change: (tx: Tx, status: OrbitStatus) => Promise<T>,
  { always = false } = {},
) {
  if (!always && !(await consumeLimit(CHANGES, userId)))
    throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  let told = false
  let notices: ReturnType<typeof noticesOf> = []
  const result = await getDb().$transaction(async (tx) => {
    const status = await lockOrbit(tx, orbitId)
    await findMembership(tx, userId, orbitId)
    const changed = await change(tx, status!)
    told = hasAnnounced(tx)
    notices = noticesOf(tx)
    return changed
  })
  if (told) runInBackground(publishPending(orbitId))
  for (const notice of notices) runInBackground(deliver(orbitId, notice))
  return result
}

/** Encerra uma órbita já travada. O convite em aberto deixa de valer junto. */
export async function endLocked(tx: Tx, orbitId: string) {
  const now = new Date()
  await tx.invite.updateMany({ where: { orbitId, closedAt: null }, data: { closedAt: now } })
  await tx.orbit.update({
    where: { id: orbitId },
    data: { status: 'ENDED', endedAt: now, pairKey: null, nickname: null },
  })
}

export const pairKey = (a: string, b: string) => [a, b].sort().join(':')

/**
 * Põe em fila o que depende do par, e não de uma órbita: dois convites cruzados, ou um bloqueio
 * no instante de um aceite. Quem trava órbita e par trava a órbita pendente primeiro.
 */
export const lockPair = (tx: Tx, a: string, b: string) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`pair:${pairKey(a, b)}`}, 0))`
