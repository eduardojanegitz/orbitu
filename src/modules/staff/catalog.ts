import type { z } from 'zod'
import type { Prisma } from '@/generated/prisma/client'
import {
  createCategory,
  moveCategory,
  renameCategory,
  searchTmdb,
  setCategory,
  setPublished,
} from '@/modules/catalog/admin'
import { isReady } from '@/modules/catalog/ready'
import { addUniverse, envClient, syncUniverse } from '@/modules/catalog/sync'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import type { Staff } from './access'
import { audit, type AuditAction } from './audit'
import type { addSchema, assignSchema, searchSchema } from './rules'

function client() {
  const found = envClient()
  if (!found) throw new HttpError(503, 'TMDB_NOT_CONFIGURED')
  return found
}

/** Ação e registro na mesma transação. */
const recorded = <T>(
  staff: Staff,
  entry: { action: AuditAction; targetId: string; detail?: string },
  change: (tx: Prisma.TransactionClient) => Promise<T>,
) =>
  getDb().$transaction(async (tx) => {
    const result = await change(tx)
    await audit({ actorId: staff.id, ...entry }, tx)
    return result
  })

export const search = (input: z.infer<typeof searchSchema>) =>
  searchTmdb(input.kind, input.query, client())

/**
 * Adicionar e sincronizar podem chamar o TMDB: ficam fora de transação, e o registro vem depois, com o
 * resultado. Uma falha também fica registrada.
 */
export async function add(staff: Staff, { kind, tmdbId }: z.infer<typeof addSchema>) {
  const tmdb = isReady(kind) ? undefined : client()
  const { id } = await addUniverse(kind, tmdbId, tmdb)
  const synced = await getDb().universe.findUniqueOrThrow({
    where: { id },
    select: { syncedAt: true },
  })
  await audit({
    actorId: staff.id,
    action: 'catalog.add',
    targetId: id,
    detail: `${kind}:${tmdbId ? `${tmdbId}:` : ''}${synced.syncedAt ? 'SUCCEEDED' : 'FAILED'}`,
  })
  return { id }
}

export async function sync(staff: Staff, id: string) {
  const found = await getDb()
    .universe.findUnique({ where: { id, source: { not: 'ORBIT' } }, select: { kind: true } })
    .catch(() => null)
  if (!found) throw new HttpError(404, 'NOT_FOUND')
  const tmdb = isReady(found.kind) ? undefined : client()
  const result = await syncUniverse(id, tmdb).then(
    () => 'SUCCEEDED',
    () => 'FAILED',
  )
  await audit({ actorId: staff.id, action: 'catalog.sync', targetId: id, detail: result })
  if (result === 'FAILED') throw new HttpError(502, 'SYNC_FAILED')
}

export const publish = (staff: Staff, id: string, published: boolean) =>
  recorded(staff, { action: published ? 'catalog.publish' : 'catalog.hide', targetId: id }, (tx) =>
    setPublished(tx, id, published),
  )

export const assign = (staff: Staff, id: string, { categoryId }: z.infer<typeof assignSchema>) =>
  recorded(
    staff,
    { action: 'catalog.category', targetId: id, detail: categoryId ?? 'none' },
    (tx) => setCategory(tx, id, categoryId),
  )

export async function create(staff: Staff, name: string) {
  return getDb().$transaction(async (tx) => {
    const { id } = await createCategory(tx, name)
    await audit({ actorId: staff.id, action: 'category.create', targetId: id }, tx)
    return { id }
  })
}

export const rename = (staff: Staff, id: string, name: string) =>
  recorded(staff, { action: 'category.rename', targetId: id }, (tx) => renameCategory(tx, id, name))

export const move = (staff: Staff, id: string, direction: 'up' | 'down') =>
  recorded(staff, { action: 'category.move', targetId: id, detail: direction }, (tx) =>
    moveCategory(tx, id, direction),
  )
