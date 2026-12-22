import { deliver } from '@/modules/notifications/notify'
import { runInBackground } from '@/platform/background'
import { grant } from '@/modules/planet/achievements'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { changeOrbit, lockOrbit, lockPair, pairKey, type OrbitAccess, type Tx } from './access'
import { codeOf, hashCode, hashToken, tokenOf } from './invite-keys'
import { INVITE_DAYS } from './rules'

const HOUR = 60 * 60
const CODE_TRIES = { name: 'invite-code', max: 10, windowSeconds: HOUR }
const RENEWED = { name: 'invite-renewed', max: 20, windowSeconds: HOUR }

/** Uma resposta só para inexistente, expirado, usado, cancelado, recusado ou bloqueado. */
const unavailable = () => new HttpError(404, 'INVITE_UNAVAILABLE')

const closeOpen = (tx: Tx, orbitId: string) =>
  tx.invite.updateMany({ where: { orbitId, closedAt: null }, data: { closedAt: new Date() } })

export function openInvite(tx: Tx, orbitId: string) {
  const id = crypto.randomUUID()
  return tx.invite.create({
    data: {
      id,
      orbitId,
      tokenHash: hashToken(tokenOf(id)),
      codeHash: hashCode(codeOf(id)),
      expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * HOUR * 1000),
    },
  })
}

// --- quem convida

/**
 * Cria um convite novo. O anterior para de funcionar no mesmo instante. `prepare` roda na mesma
 * transação: é onde a rota resolve os votos já dados, que este módulo não lê.
 */
export async function renewInvite(access: OrbitAccess, prepare: (tx: Tx) => Promise<void>) {
  if (!(await consumeLimit(RENEWED, access.userId))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  await changeOrbit(access, async (tx, status) => {
    if (status !== 'PENDING') throw new HttpError(409, 'ORBIT_CHANGED')
    await prepare(tx)
    await closeOpen(tx, access.orbitId)
    await openInvite(tx, access.orbitId)
  })
}

export const cancelInvite = (access: OrbitAccess) =>
  changeOrbit(
    access,
    async (tx, status) => {
      if (status !== 'PENDING') throw new HttpError(409, 'ORBIT_CHANGED')
      await closeOpen(tx, access.orbitId)
    },
    { always: true },
  )

const isOpen = () => ({ closedAt: null, expiresAt: { gt: new Date() } })

export async function getOpenInvite({ orbitId }: OrbitAccess) {
  const invite = await getDb().invite.findFirst({
    where: { orbitId, orbit: { status: 'PENDING' }, ...isOpen() },
  })
  if (!invite) return null
  const token = tokenOf(invite.id)
  // Se o segredo do servidor mudou, o link calculado agora não abriria este convite.
  if (hashToken(token) !== invite.tokenHash) return null
  return { token, code: codeOf(invite.id), expiresAt: invite.expiresAt }
}

// --- quem recebe. O token, guardado em cookie, é a prova de que a pessoa tem o convite.

const withHost = {
  select: {
    type: true,
    members: { where: { slot: 'A' }, select: { user: { select: { id: true, name: true } } } },
  },
} as const

/** Encontra o convite pelo token, aberto ou não. */
async function findByToken(token: string | undefined) {
  if (!token) return null
  const invite = await getDb().invite.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { orbit: withHost },
  })
  const host = invite?.orbit.members[0]?.user
  return invite && host ? { invite, host } : null
}

const isBlocked = async (db: Tx, a: string, b: string) =>
  (await db.block.count({
    where: {
      OR: [
        { blockerId: a, blockedId: b },
        { blockerId: b, blockedId: a },
      ],
    },
  })) > 0

/**
 * O que a pessoa vê antes de decidir. Não informa se já existem votos nem por que um convite
 * deixou de valer. `userId` fica vazio enquanto ela não entrou na conta.
 */
export async function previewInvite(token: string | undefined, userId?: string) {
  const found = await findByToken(token)
  if (!found) return null
  const { invite, host } = found
  if (invite.closedAt || invite.expiresAt <= new Date()) return null
  if (userId && (await isBlocked(getDb(), userId, host.id))) return null
  return { id: invite.id, host: host.name, type: invite.orbit.type, own: userId === host.id }
}

/** Quem enviou o convite, mesmo encerrado, para quem o recebeu poder bloquear ou denunciar. */
export async function findInviter(token: string | undefined, userId: string) {
  const found = await findByToken(token)
  if (!found || found.host.id === userId) return null
  return { id: found.host.id, name: found.host.name, orbitId: found.invite.orbitId }
}

export async function requireInviter(token: string | undefined, userId: string) {
  const found = await findInviter(token, userId)
  if (!found) throw unavailable()
  return found
}

/** Confere o link recebido antes de guardá-lo no cookie. */
export async function openByToken(token: string) {
  if (!(await previewInvite(token))) throw unavailable()
  return token
}

/** Exige conta e limita tentativas: o código é curto o bastante para alguém tentar adivinhar. */
export async function openByCode(code: string, userId: string) {
  if (!(await consumeLimit(CODE_TRIES, userId))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  const invite = await getDb().invite.findUnique({ where: { codeHash: hashCode(code) } })
  const token = invite && tokenOf(invite.id)
  if (!token || !(await previewInvite(token, userId))) throw unavailable()
  return token
}

/**
 * Aceite. `inviteId` é o convite que estava na tela: se outra aba trocou o cookie, a pessoa não
 * entra em uma órbita que não viu.
 */
export async function acceptInvite(token: string | undefined, inviteId: string, userId: string) {
  const found = await findByToken(token)
  if (!found || found.invite.id !== inviteId) throw unavailable()
  const { host, invite } = found
  const { orbitId } = invite
  if (host.id === userId) throw new HttpError(409, 'OWN_INVITE')
  const earned = await getDb().$transaction(async (tx) => {
    if ((await lockOrbit(tx, orbitId)) !== 'PENDING') throw unavailable()
    await lockPair(tx, host.id, userId)
    if (await isBlocked(tx, host.id, userId)) throw unavailable()
    const used = await tx.invite.updateMany({
      where: { id: inviteId, ...isOpen() },
      data: { closedAt: new Date() },
    })
    if (used.count === 0) throw unavailable()
    const key = pairKey(host.id, userId)
    // Sair por erro desfaz o uso do convite: ele continua valendo.
    if (await tx.orbit.count({ where: { pairKey: key } }))
      throw new HttpError(409, 'ALREADY_LINKED')
    await tx.orbitMember.create({ data: { orbitId, slot: 'B', userId } })
    await tx.orbit.update({
      where: { id: orbitId },
      data: { status: 'ACTIVE', activatedAt: new Date(), pairKey: key, nickname: null },
    })
    return grant(tx, { orbitId, userId }, { together: true })
  })
  runInBackground(deliver(orbitId, { to: 'A', category: 'messages' }))
  return { id: orbitId, earned }
}

/** Vale também sem conta: quem tem o link pode dizer que não conhece a pessoa. */
export async function declineInvite(token: string | undefined, inviteId: string, userId?: string) {
  const found = await findByToken(token)
  if (!found || found.invite.id !== inviteId) throw unavailable()
  if (found.host.id === userId) throw new HttpError(409, 'OWN_INVITE')
  await getDb().$transaction(async (tx) => {
    await lockOrbit(tx, found.invite.orbitId)
    const { count } = await tx.invite.updateMany({
      where: { id: inviteId, ...isOpen() },
      data: { closedAt: new Date() },
    })
    if (count === 0) throw unavailable()
  })
}
