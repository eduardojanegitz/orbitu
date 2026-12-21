import { randomUUID } from 'node:crypto'
import type { z } from 'zod'
import type { Prisma } from '@/generated/prisma/client'
import { addUniverseCard } from '@/modules/chat/cards'
import { retireItem } from '@/modules/discovery/retire'
import { changeOrbit, type OrbitAccess, type Tx } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { coverPath, type CoverName } from '@/ui/cover-names'
import {
  LIST_ITEMS_MAX,
  ORBIT_UNIVERSES_MAX,
  type editItemSchema,
  type editUniverseSchema,
  type itemSchema,
  type moveSchema,
  type universeSchema,
} from './orbit-rules'

/**
 * Universos que a dupla cria para si (ADR 0039). Só a própria órbita os enxerga: qualquer outra
 * pessoa, órbita ou o painel recebe o mesmo 404 de um id que não existe. Quem criou o universo
 * cuida do nome, da capa e de apagá-lo; cada pessoa cuida dos próprios itens; a ordem é dos dois.
 */
const ours = (orbitId: string) =>
  ({ orbitId, source: 'ORBIT', removedAt: null }) satisfies Prisma.UniverseWhereInput

const notFound = () => new HttpError(404, 'NOT_FOUND')
const notYours = () => new HttpError(403, 'NOT_YOURS')

const live = { removedAt: null } as const

export async function listOrbitUniverses({ orbitId, slot }: OrbitAccess) {
  const rows = await getDb().universe.findMany({
    where: ours(orbitId),
    select: {
      id: true,
      title: true,
      cover: true,
      createdBy: true,
      _count: { select: { items: { where: live } } },
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
  return rows.map(({ id, title, cover, createdBy, _count }) => ({
    id,
    name: title ?? '',
    cover: cover as CoverName,
    mine: createdBy === slot,
    items: _count.items,
  }))
}

export type OrbitUniverseSummary = Awaited<ReturnType<typeof listOrbitUniverses>>[number]

/** O universo com os itens, na ordem da dupla. Nenhum dado de voto entra aqui. */
export async function getOrbitUniverse({ orbitId, slot }: OrbitAccess, universeId: string) {
  const universe = await getDb()
    .universe.findFirst({
      where: { id: universeId, ...ours(orbitId) },
      select: {
        id: true,
        title: true,
        description: true,
        cover: true,
        createdBy: true,
        items: {
          where: live,
          select: { id: true, title: true, overview: true, createdBy: true },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
        },
      },
    })
    .catch(() => null)
  if (!universe) throw notFound()
  return {
    id: universe.id,
    name: universe.title ?? '',
    description: universe.description ?? '',
    cover: universe.cover as CoverName,
    mine: universe.createdBy === slot,
    items: universe.items.map(({ id, title, overview, createdBy }) => ({
      id,
      title: title ?? '',
      description: overview ?? '',
      mine: createdBy === slot,
    })),
  }
}

export type OrbitUniverse = Awaited<ReturnType<typeof getOrbitUniverse>>
export type OrbitItem = OrbitUniverse['items'][number]

async function findUniverse(tx: Tx, { orbitId }: OrbitAccess, universeId: string) {
  const universe = await tx.universe.findFirst({
    where: { id: universeId, ...ours(orbitId) },
    select: { id: true, title: true, cover: true, createdBy: true },
  })
  if (!universe) throw notFound()
  return universe
}

async function findItem(tx: Tx, { orbitId }: OrbitAccess, itemId: string) {
  const item = await tx.item.findFirst({
    where: { id: itemId, ...live, universe: ours(orbitId) },
    select: { id: true, universeId: true, position: true, createdBy: true },
  })
  if (!item) throw notFound()
  return item
}

export const createUniverse = (
  access: OrbitAccess,
  { name, description, cover }: z.infer<typeof universeSchema>,
) =>
  changeOrbit(access, async (tx) => {
    const { orbitId, slot } = access
    if ((await tx.universe.count({ where: ours(orbitId) })) >= ORBIT_UNIVERSES_MAX)
      throw new HttpError(409, 'TOO_MANY_UNIVERSES')
    const id = randomUUID()
    await tx.universe.create({
      data: {
        id,
        slug: `orbita-${id}`,
        kind: 'LIST',
        source: 'ORBIT',
        externalId: id,
        title: name,
        originalTitle: name,
        description: description || null,
        cover,
        orbitId,
        createdBy: slot,
      },
    })
    await addUniverseCard(tx, access, 'UNIVERSE_CREATED', name)
    return { id }
  })

/** Só quem criou. Trocar a capa troca também a dos itens, que repetem a do universo. */
export const editUniverse = (
  access: OrbitAccess,
  { universeId, name, description, cover }: z.infer<typeof editUniverseSchema>,
) =>
  changeOrbit(access, async (tx) => {
    const universe = await findUniverse(tx, access, universeId)
    if (universe.createdBy !== access.slot) throw notYours()
    await tx.universe.update({
      where: { id: universeId },
      data: { title: name, originalTitle: name, description: description || null, cover },
    })
    if (universe.cover !== cover)
      await tx.item.updateMany({
        where: { universeId, ...live },
        data: { imagePath: coverPath(cover) },
      })
  })

/**
 * Só quem criou, e leva os itens dos dois. Item com match fica sem texto, e o universo também,
 * se algum ficou: o card da conversa ainda aponta para ele.
 */
export const removeUniverse = (access: OrbitAccess, universeId: string) =>
  changeOrbit(access, async (tx) => {
    const universe = await findUniverse(tx, access, universeId)
    if (universe.createdBy !== access.slot) throw notYours()
    const items = await tx.item.findMany({ where: { universeId, ...live }, select: { id: true } })
    let kept = await tx.item.count({ where: { universeId, removedAt: { not: null } } })
    for (const { id } of items) if (!(await retireItem(tx, id))) kept += 1
    // Quem estava nele volta ao primeiro da lista na próxima visita.
    await tx.orbitMember.updateMany({ where: { universeId }, data: { universeId: null } })
    if (kept) {
      await tx.universe.update({
        where: { id: universeId },
        data: {
          title: null,
          originalTitle: '',
          description: null,
          removedAt: new Date(),
        },
      })
    } else {
      await tx.universe.delete({ where: { id: universeId } })
    }
    await addUniverseCard(tx, access, 'UNIVERSE_REMOVED', universe.title ?? '')
  })

export const addItem = (
  access: OrbitAccess,
  { universeId, title, description }: z.infer<typeof itemSchema>,
) =>
  changeOrbit(access, async (tx) => {
    const universe = await findUniverse(tx, access, universeId)
    const where = { universeId, ...live }
    const [count, { _max }] = await Promise.all([
      tx.item.count({ where }),
      tx.item.aggregate({ where, _max: { position: true } }),
    ])
    if (count >= LIST_ITEMS_MAX) throw new HttpError(409, 'UNIVERSE_FULL')
    const id = randomUUID()
    await tx.item.create({
      data: {
        id,
        universeId,
        externalId: id,
        title,
        originalTitle: title,
        overview: description || null,
        originalOverview: description || null,
        originalLanguage: 'pt',
        imagePath: coverPath(universe.cover as CoverName),
        createdBy: access.slot,
        position: (_max.position ?? 0) + 1,
      },
    })
    return { id }
  })

/** Só quem criou. Os votos ficam: editar serve para corrigir (ADR 0039). */
export const editItem = (
  access: OrbitAccess,
  { itemId, title, description }: z.infer<typeof editItemSchema>,
) =>
  changeOrbit(access, async (tx) => {
    const item = await findItem(tx, access, itemId)
    if (item.createdBy !== access.slot) throw notYours()
    await tx.item.update({
      where: { id: itemId },
      data: {
        title,
        originalTitle: title,
        overview: description || null,
        originalOverview: description || null,
      },
    })
  })

export const removeItem = (access: OrbitAccess, itemId: string) =>
  changeOrbit(access, async (tx) => {
    const item = await findItem(tx, access, itemId)
    if (item.createdBy !== access.slot) throw notYours()
    await retireItem(tx, itemId)
  })

/** Qualquer um dos dois: troca de lugar com o vizinho. No começo ou no fim, nada muda. */
export const moveItem = (access: OrbitAccess, { itemId, direction }: z.infer<typeof moveSchema>) =>
  changeOrbit(access, async (tx) => {
    const item = await findItem(tx, access, itemId)
    const position = item.position ?? 0
    const up = direction === 'up'
    const neighbor = await tx.item.findFirst({
      where: {
        universeId: item.universeId,
        ...live,
        position: up ? { lt: position } : { gt: position },
      },
      orderBy: { position: up ? 'desc' : 'asc' },
      select: { id: true, position: true },
    })
    if (!neighbor) return
    await tx.item.update({ where: { id: neighbor.id }, data: { position } })
    await tx.item.update({ where: { id: itemId }, data: { position: neighbor.position } })
  })

/**
 * O que a outra pessoa escreveu nos universos, para acompanhar uma denúncia (ADR 0039): os
 * universos e os 20 itens mais novos, ou só os `ids` pedidos, quando a denúncia é enviada.
 */
export async function writingsOf(
  { orbitId, slot }: { orbitId: string; slot: OrbitAccess['slot'] },
  ids?: string[],
) {
  const db = getDb()
  const other = { not: slot }
  const chosen = ids && { id: { in: ids } }
  const [universes, items] = await Promise.all([
    db.universe.findMany({
      where: { ...ours(orbitId), createdBy: other, ...chosen },
      select: { id: true, title: true, description: true, createdAt: true },
    }),
    db.item.findMany({
      where: { ...live, createdBy: other, universe: ours(orbitId), ...chosen },
      select: { id: true, title: true, overview: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: ids ? undefined : 20,
    }),
  ])
  const join = (...parts: (string | null)[]) => parts.filter(Boolean).join('\n')
  return [
    ...universes.map(({ id, title, description, createdAt }) => ({
      id,
      kind: 'UNIVERSE' as const,
      text: join(title, description),
      sentAt: createdAt,
    })),
    ...items.map(({ id, title, overview, createdAt }) => ({
      id,
      kind: 'ITEM' as const,
      text: join(title, overview),
      sentAt: createdAt,
    })),
  ]
}
