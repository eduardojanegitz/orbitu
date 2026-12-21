import type { OrbitAccess } from '@/modules/orbits/access'
import type { EndedAccess } from '@/modules/orbits/safety'
import { writingsOf } from '@/modules/catalog/orbit-universes'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'

const SHOWN = 20

/** O que a outra pessoa escreveu e ainda existe. */
const theirs = ({ orbitId, slot }: OrbitAccess | EndedAccess) => ({
  orbitId,
  kind: 'TEXT' as const,
  slot: { not: slot },
  text: { not: null },
})

/**
 * As últimas mensagens da outra pessoa, o que ela escreveu nos universos da órbita e o que levou
 * até aqui, para escolher. Em ordem de envio.
 */
export async function getReportable(access: OrbitAccess | EndedAccess, chosen?: string) {
  const db = getDb()
  const where = theirs(access)
  const select = { id: true, seq: true, text: true, createdAt: true }
  const [latest, origin, writings] = await Promise.all([
    db.message.findMany({ where, select, orderBy: { seq: 'desc' }, take: SHOWN }),
    chosen ? db.message.findFirst({ where: { ...where, id: chosen }, select }) : null,
    writingsOf(access),
  ])
  const rows = origin && !latest.some(({ id }) => id === origin.id) ? [...latest, origin] : latest
  const messages = rows.map(({ id, text, createdAt }) => ({
    id,
    kind: 'MESSAGE' as const,
    text: text!,
    sentAt: createdAt,
  }))
  const shown = [...messages, ...writings]
  if (chosen && !shown.some(({ id }) => id === chosen))
    shown.push(...(await writingsOf(access, [chosen])))
  return shown.toSorted((a, b) => a.sentAt.getTime() - b.sentAt.getTime())
}

export type Reportable = Awaited<ReturnType<typeof getReportable>>[number]

/** Copia só o que foi escolhido. Um id de outra órbita, próprio ou apagado recusa o envio. */
export async function copyExcerpts(access: OrbitAccess | EndedAccess, ids: string[]) {
  const unique = [...new Set(ids)]
  if (!unique.length) return []
  const [rows, writings] = await Promise.all([
    getDb().message.findMany({
      where: { ...theirs(access), id: { in: unique } },
      select: { text: true, createdAt: true },
      orderBy: { seq: 'asc' },
    }),
    writingsOf(access, unique),
  ])
  if (rows.length + writings.length !== unique.length) throw new HttpError(409, 'EXCERPT_GONE')
  return [
    ...rows.map(({ text, createdAt }) => ({
      kind: 'MESSAGE' as const,
      text: text!,
      sentAt: createdAt,
    })),
    ...writings.map(({ kind, text, sentAt }) => ({ kind, text, sentAt })),
  ]
}
