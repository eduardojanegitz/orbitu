import { deliver } from '@/modules/notifications/notify'
import { getDb } from '@/platform/db'
import { isPushOn } from '@/platform/push'
import { isSchedulerOn, scheduleCall } from '@/platform/scheduler'
import { countUsage } from '@/platform/usage'

const MINUTE = 60 * 1000
const BEFORE = 60 * MINUTE
/** Depois disto o programa já começou, e lembrar só confunde. */
const TOO_LATE = 15 * MINUTE

/** Sem agendador ou sem avisos no aparelho, a chave não aparece: prometeria o que não viria. */
export const areRemindersOn = () => isSchedulerOn() && isPushOn()

/** Cerca de uma hora antes. Marcado em cima da hora, no próprio horário. */
export function reminderTime(startsAt: Date, now = Date.now()) {
  const early = startsAt.getTime() - BEFORE
  return new Date(early > now ? early : startsAt.getTime())
}

/**
 * Depois do commit, porque é uma chamada externa. O código é a versão do plano: qualquer mudança
 * cria outra, e o alarme da antiga não encontra mais nada. Por isso não há o que cancelar.
 */
export async function scheduleReminder(plan: { revision: string; startsAt: Date }) {
  if (!areRemindersOn()) return
  const at = reminderTime(plan.startsAt)
  // Repetir é seguro: o mesmo código é o mesmo alarme.
  try {
    await scheduleCall(plan.revision, at).catch(() => scheduleCall(plan.revision, at))
  } catch (error) {
    await countUsage('REMINDER_FAILED')
    throw error
  }
  await getDb().plan.updateMany({
    where: { revision: plan.revision },
    data: { scheduledAt: new Date() },
  })
}

const valid = {
  remind: true,
  remindedAt: null,
  match: {
    status: 'ACTIVE',
    experience: 'PLANNED',
    orbit: { status: 'ACTIVE' },
  },
} as const

/** O alarme pode tocar duas vezes: só a primeira encontra o lembrete por enviar. */
export async function fireReminder(revision: string, now = Date.now()) {
  const db = getDb()
  const { count } = await db.plan.updateMany({
    where: { ...valid, revision, startsAt: { gt: new Date(now - TOO_LATE) } },
    data: { remindedAt: new Date(now) },
  })
  if (!count) return
  const plan = await db.plan.findFirst({
    where: { revision },
    select: { match: { select: { orbitId: true, itemId: true } } },
  })
  if (!plan) return
  const { orbitId, itemId } = plan.match
  await deliver(orbitId, { category: 'reminders', itemId })
}

const BATCH = 100

/** Tarefa diária: o que o agendador não recebeu. Devolve só contagens. */
export async function scheduleLate(now = Date.now()) {
  const count = { scheduled: 0, failed: 0 }
  if (!areRemindersOn()) return count
  const late = await getDb().plan.findMany({
    where: { ...valid, scheduledAt: null, startsAt: { gt: new Date(now) } },
    select: { revision: true, startsAt: true },
    orderBy: { startsAt: 'asc' },
    take: BATCH,
  })
  for (const plan of late) {
    try {
      await scheduleReminder(plan)
      count.scheduled++
    } catch {
      count.failed++
    }
  }
  return count
}
