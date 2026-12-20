import { addPlanCard } from '@/modules/chat/cards'
import { setExperience } from '@/modules/discovery/matches'
import { changeOrbit, type OrbitAccess, type Tx } from '@/modules/orbits/access'
import { announce } from '@/modules/orbits/events'
import { grant } from '@/modules/planet/achievements'
import type { AchievementKey } from '@/modules/planet/rules'
import { runInBackground } from '@/platform/background'
import { HttpError } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { areRemindersOn, scheduleReminder } from './reminders'
import { MAX_YEARS, type PlanInput } from './rules'
import { toInstant } from './time'

const CHANGES = { name: 'plan', max: 60, windowSeconds: 60 }

const changed = () => new HttpError(409, 'PLAN_CHANGED')

async function activeMatch(tx: Tx, orbitId: string, itemId: string) {
  const match = await tx.match.findUnique({
    where: { orbitId_itemId: { orbitId, itemId } },
    select: { id: true, status: true, experience: true, plan: true },
  })
  if (!match) throw new HttpError(404, 'ITEM_NOT_FOUND')
  if (match.status !== 'ACTIVE') throw new HttpError(409, 'MATCH_INACTIVE')
  return match
}

/** Toda mudança de plano: limite por pessoa e, com a órbita travada, um match ainda ativo. */
async function change(
  access: OrbitAccess,
  itemId: string,
  act: (tx: Tx, match: Awaited<ReturnType<typeof activeMatch>>) => Promise<unknown>,
) {
  if (!(await consumeLimit(CHANGES, access.userId))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  await changeOrbit(access, async (tx) => act(tx, await activeMatch(tx, access.orbitId, itemId)))
}

/** Marca ou remarca. Quem salva sobre um plano que já mudou recebe um aviso em vez de apagá-lo. */
export async function savePlan(access: OrbitAccess, input: PlanInput, now = Date.now()) {
  const startsAt = toInstant(input.date, input.time, input.timeZone)
  const latest = new Date(now)
  latest.setUTCFullYear(latest.getUTCFullYear() + MAX_YEARS)
  if (!startsAt || startsAt.getTime() <= now || startsAt > latest)
    throw new HttpError(400, 'PLAN_TIME')
  const remind = !!input.remind && areRemindersOn()
  let saved: { revision: string; startsAt: Date } | undefined
  await change(access, input.itemId, async (tx, { id, experience, plan }) => {
    if (experience === 'COMPLETED') throw changed()
    const sameTime = plan?.startsAt.getTime() === startsAt.getTime()
    // Nova tentativa de um envio cuja resposta se perdeu.
    if (sameTime && plan.remind === remind) return
    if ((plan?.revision ?? null) !== input.revision) throw changed()
    saved = { startsAt, revision: crypto.randomUUID() }
    const data = {
      ...saved,
      timeZone: input.timeZone,
      remind,
      scheduledAt: null,
      remindedAt: null,
    }
    await tx.plan.upsert({
      where: { matchId: id },
      create: { matchId: id, ...data },
      update: data,
    })
    await setExperience(tx, id, 'PLANNED')
    // Só o lembrete mudou: as telas se atualizam, sem card repetindo a mesma data.
    if (sameTime) await announce(tx, access.orbitId)
    else await addPlanCard(tx, access, id, plan ? 'PLAN_CHANGED' : 'PLAN_SET', startsAt)
  })
  if (saved && remind) runInBackground(scheduleReminder(saved))
}

export const cancelPlan = (
  access: OrbitAccess,
  { itemId, revision }: { itemId: string; revision: string },
) =>
  change(access, itemId, async (tx, { id, experience, plan }) => {
    if (experience === 'COMPLETED') throw changed()
    if (!plan) return
    if (plan.revision !== revision) throw changed()
    await dropPlan(tx, id)
    await addPlanCard(tx, access, id, 'PLAN_CANCELLED', plan.startsAt)
  })

/** Desfazer o realizado devolve o plano que havia. Responde com as conquistas novas de quem marcou. */
export async function setCompleted(
  access: OrbitAccess,
  { itemId, completed }: { itemId: string; completed: boolean },
) {
  let earned: AchievementKey[] = []
  await change(access, itemId, async (tx, { id, experience, plan }) => {
    if ((experience === 'COMPLETED') === completed) return
    await setExperience(tx, id, completed ? 'COMPLETED' : plan ? 'PLANNED' : 'PENDING')
    await addPlanCard(tx, access, id, completed ? 'COMPLETED' : 'REOPENED')
    if (completed) earned = await grant(tx, access, { together: true })
  })
  return { earned }
}

/**
 * Com a órbita travada: ao desmarcar, ou quando o match deixa de valer. Neste caso nada entra na
 * conversa, porque o card diria quem mudou o voto.
 */
export async function dropPlan(tx: Tx, matchId: string) {
  await tx.plan.deleteMany({ where: { matchId } })
  await setExperience(tx, matchId, 'PENDING')
}
