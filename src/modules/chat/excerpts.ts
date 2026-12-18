import type { OrbitAccess } from '@/modules/orbits/access'
import type { EndedAccess } from '@/modules/orbits/safety'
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

/** As últimas mensagens da outra pessoa, para escolher, e a que levou até aqui. */
export async function getReportable(access: OrbitAccess | EndedAccess, chosen?: string) {
  const db = getDb()
  const where = theirs(access)
  const select = { id: true, seq: true, text: true, createdAt: true }
  const [latest, origin] = await Promise.all([
    db.message.findMany({ where, select, orderBy: { seq: 'desc' }, take: SHOWN }),
    chosen ? db.message.findFirst({ where: { ...where, id: chosen }, select }) : null,
  ])
  const rows = origin && !latest.some(({ id }) => id === origin.id) ? [...latest, origin] : latest
  return rows
    .toSorted((a, b) => a.seq - b.seq)
    .map(({ id, text, createdAt }) => ({ id, text: text!, sentAt: createdAt }))
}

export type Reportable = Awaited<ReturnType<typeof getReportable>>[number]

/** Copia só o que foi escolhido. Um id de outra conversa, próprio ou apagado recusa o envio. */
export async function copyExcerpts(access: OrbitAccess | EndedAccess, ids: string[]) {
  const unique = [...new Set(ids)]
  if (!unique.length) return []
  const rows = await getDb().message.findMany({
    where: { ...theirs(access), id: { in: unique } },
    select: { text: true, createdAt: true },
    orderBy: { seq: 'asc' },
  })
  if (rows.length !== unique.length) throw new HttpError(409, 'EXCERPT_GONE')
  return rows.map(({ text, createdAt }) => ({ text: text!, sentAt: createdAt }))
}
