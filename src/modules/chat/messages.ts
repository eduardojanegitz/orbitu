import type { Prisma } from '@/generated/prisma/client'
import type { Slot } from '@/generated/prisma/enums'
import { formOf, imageUrl, presentTexts, withKind } from '@/modules/catalog/present'
import { presentShared } from '@/modules/discovery/matches'
import { changeOrbit, type OrbitAccess } from '@/modules/orbits/access'
import { announce } from '@/modules/orbits/events'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { append } from './cards'
import { PAGE_SIZE, type Range, type ReactionName } from './rules'

const SENDS = { name: 'message', max: 60, windowSeconds: 60 }
const TOUCHES = { name: 'message-touch', max: 120, windowSeconds: 60 }
/** Ao atualizar uma conversa já aberta. Além disto, a pessoa volta a buscar as anteriores. */
const REFRESH_MAX = 500

const shape = {
  id: true,
  seq: true,
  kind: true,
  slot: true,
  clientId: true,
  text: true,
  planAt: true,
  createdAt: true,
  reactions: { select: { slot: true, reaction: true } },
  match: {
    select: {
      status: true,
      experience: true,
      plan: { select: { startsAt: true, revision: true, remind: true } },
      item: withKind,
    },
  },
} satisfies Prisma.MessageSelect

type Row = Prisma.MessageGetPayload<{ select: typeof shape }>

function presentItem({ item, ...match }: NonNullable<Row['match']>) {
  const { active, experience } = presentShared(match)
  const { title, titleLanguage } = presentTexts(item)
  const { id, season, episode, imagePath } = item
  const form = formOf(item.universe.kind)
  const image = imageUrl(imagePath, 300)
  // Apagado de um universo da órbita: sem texto nem link, só o aviso de que não vale mais.
  const removed = item.removedAt !== null
  return { id, title, titleLanguage, form, season, episode, image, active, experience, removed }
}

/** O plano citado no card ainda é o que vale? Realizado não desmente a data. */
const isCurrent = ({ planAt, match }: Row) =>
  match!.status === 'ACTIVE' &&
  match!.experience !== 'PENDING' &&
  match!.plan?.startsAt.getTime() === planAt?.getTime()

const present = (me: Slot) => (row: Row) => {
  const { id, seq, kind, slot, clientId, text, planAt, createdAt, reactions, match } = row
  const reactionOf = (mine: boolean) =>
    reactions.find((each) => (each.slot === me) === mine)?.reaction ?? null
  const mine = slot === me
  return {
    id,
    seq,
    kind,
    mine,
    /** Só para quem enviou reconhecer a mensagem que estava a caminho. */
    clientId: mine ? clientId : null,
    text,
    // A hora do card de match diria quando alguém votou.
    sentAt: kind === 'MATCH' ? null : createdAt.toISOString(),
    plan: planAt && { startsAt: planAt.toISOString(), current: isCurrent(row) },
    item: match && presentItem(match),
    reactions: { mine: reactionOf(true), theirs: reactionOf(false) },
  }
}

export type ChatMessage = ReturnType<ReturnType<typeof present>>

/** Em ordem, da mais antiga para a mais nova. */
export async function getMessages({ orbitId, slot }: OrbitAccess, range: Range = {}) {
  const [seq, size] =
    'before' in range
      ? [{ lt: range.before }, PAGE_SIZE]
      : 'from' in range
        ? [{ gte: range.from }, REFRESH_MAX]
        : [undefined, PAGE_SIZE]
  const rows = await getDb().message.findMany({
    where: { orbitId, seq },
    select: shape,
    orderBy: { seq: 'desc' },
    take: size,
  })
  return rows.map(present(slot)).reverse()
}

export type ChatMessages = Awaited<ReturnType<typeof getMessages>>

/** Onde está o card de um match, para abrir a conversa nele. */
export const findMatchCard = async ({ orbitId }: OrbitAccess, itemId: string) =>
  (
    await getDb().message.findFirst({
      where: { orbitId, kind: 'MATCH', match: { itemId } },
      select: { seq: true },
    })
  )?.seq

/** Repetir um envio com o mesmo `clientId` devolve a mensagem que já existe. */
export async function sendMessage(
  access: OrbitAccess,
  { clientId, text }: { clientId: string; text: string },
) {
  if (!(await consumeLimit(SENDS, access.userId))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  const { orbitId, slot } = access
  return changeOrbit(access, async (tx, status) => {
    if (status !== 'ACTIVE') throw new HttpError(409, 'ORBIT_CHANGED')
    const sent = await tx.message.findUnique({
      where: { orbitId_slot_clientId: { orbitId, slot, clientId } },
      select: { seq: true },
    })
    return sent ?? (await append(tx, orbitId, { kind: 'TEXT', slot, clientId, text }))
  })
}

/** Apaga o texto do banco, para os dois. A posição fica, com "Mensagem apagada". */
export async function deleteMessage(access: OrbitAccess, id: string) {
  if (!(await consumeLimit(TOUCHES, access.userId))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  const { orbitId, slot } = access
  await changeOrbit(access, async (tx) => {
    const { count } = await tx.message.updateMany({
      where: { id, orbitId, slot, kind: 'TEXT' },
      data: { text: null },
    })
    // Da outra pessoa, do sistema ou inexistente: a mesma resposta.
    if (!count) throw new HttpError(404, 'MESSAGE_NOT_FOUND')
    await tx.messageReaction.deleteMany({ where: { messageId: id } })
    await announce(tx, orbitId)
  })
}

/** Uma reação por pessoa: outra toma o lugar, `null` tira. */
export async function react(
  access: OrbitAccess,
  { id, reaction }: { id: string; reaction: ReactionName | null },
) {
  if (!(await consumeLimit(TOUCHES, access.userId))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  const { orbitId, slot } = access
  await changeOrbit(access, async (tx) => {
    const message = await tx.message.findFirst({ where: { id, orbitId } })
    if (!message || (message.kind === 'TEXT' && message.text === null))
      throw new HttpError(404, 'MESSAGE_NOT_FOUND')
    const key = { messageId: id, slot }
    if (!reaction) await tx.messageReaction.deleteMany({ where: key })
    else
      await tx.messageReaction.upsert({
        where: { messageId_slot: key },
        create: { ...key, reaction },
        update: { reaction },
      })
    await announce(tx, orbitId)
  })
}
