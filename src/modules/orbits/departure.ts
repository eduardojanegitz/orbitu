import { getDb } from '@/platform/db'
import { endLocked, lockOrbit, type Tx } from './access'

/**
 * Tira a pessoa de tudo o que o módulo guarda, dentro da transação que exclui a conta (ADR 0017).
 * A outra pessoa de cada órbita só percebe que ela terminou: não há aviso nem motivo.
 */
export async function leaveEverything(tx: Tx, userId: string) {
  const memberships = await tx.orbitMember.findMany({
    where: { userId },
    select: { orbitId: true },
    orderBy: { orbitId: 'asc' },
  })
  const ids = memberships.map(({ orbitId }) => orbitId)
  for (const orbitId of ids) {
    if ((await lockOrbit(tx, orbitId)) !== 'ENDED') await endLocked(tx, orbitId)
  }
  // Os votos e favoritos da pessoa saem junto, em cascata. As mensagens ficam até a órbita ser
  // apagada: são também da conversa de quem ficou (ADR 0025).
  await tx.orbitMember.deleteMany({ where: { userId } })
  // Quem ficou ainda pode exportar a órbita por 30 dias. Sem ninguém, ela sai na hora.
  await tx.orbit.deleteMany({ where: { id: { in: ids }, members: { none: {} } } })

  await tx.block.deleteMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] } })
  // A denúncia contra a pessoa continua como prova, com nome e e-mail. A feita por ela perde o autor.
  const { name, email } = await tx.user.findUniqueOrThrow({
    where: { id: userId },
    select: { name: true, email: true },
  })
  await tx.report.updateMany({
    where: { reportedId: userId },
    data: { reportedId: null, reportedName: name, reportedEmail: email },
  })
  await tx.report.updateMany({ where: { reporterId: userId }, data: { reporterId: null } })
}

const DAY = 24 * 60 * 60 * 1000
export const KEEP_ENDED_DAYS = 30
export const exportCutoff = (now = Date.now()) => new Date(now - KEEP_ENDED_DAYS * DAY)

/**
 * O que a pessoa guardou nas órbitas. Nunca entra o que a outra pessoa fez: bloqueios e denúncias
 * recebidos e o e-mail dela. Votos e matches vêm de `exportVotes`, no módulo discovery.
 */
export async function exportOrbitData(userId: string) {
  const db = getDb()
  const [orbits, blocks, reports] = await Promise.all([
    db.orbit.findMany({
      where: {
        members: { some: { userId } },
        OR: [{ status: { not: 'ENDED' } }, { endedAt: { gte: exportCutoff() } }],
      },
      select: {
        id: true,
        type: true,
        status: true,
        nickname: true,
        createdAt: true,
        activatedAt: true,
        endedAt: true,
        members: {
          select: {
            userId: true,
            slot: true,
            joinedAt: true,
            user: { select: { name: true } },
            universe: { select: { slug: true, title: true, originalTitle: true } },
          },
        },
        // Os universos da órbita são dos dois e entram no arquivo de cada um (ADR 0039).
        universes: {
          where: { source: 'ORBIT', removedAt: null },
          select: {
            title: true,
            description: true,
            createdBy: true,
            createdAt: true,
            items: {
              where: { removedAt: null },
              select: { title: true, overview: true, createdBy: true },
              orderBy: [{ position: 'asc' }, { id: 'asc' }],
            },
          },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
      },
      orderBy: { createdAt: 'asc' },
    }),
    db.block.findMany({
      where: { blockerId: userId },
      select: { createdAt: true, blocked: { select: { name: true } } },
    }),
    db.report.findMany({
      where: { reporterId: userId },
      select: {
        orbitId: true,
        reason: true,
        details: true,
        createdAt: true,
        reportedName: true,
        reported: { select: { name: true } },
        excerpts: { select: { text: true, sentAt: true }, orderBy: { sentAt: 'asc' } },
      },
    }),
  ])
  return {
    orbits: orbits.map(({ members, universes, ...orbit }) => {
      const me = members.find((member) => member.userId === userId)!
      const other = members.find((member) => member.userId !== userId)
      return {
        ...orbit,
        joinedAt: me.joinedAt,
        // Só o universo escolhido pela própria pessoa: o da outra é dela (ADR 0038).
        chosenUniverse: me.universe && {
          slug: me.universe.slug,
          name: me.universe.title ?? me.universe.originalTitle,
        },
        // Sem a outra pessoa: ainda não aceitou, ou excluiu a conta.
        otherPerson: other ? { name: other.user.name } : null,
        universes: universes.map(({ title, description, createdBy, createdAt, items }) => ({
          name: title,
          description,
          createdByMe: createdBy === me.slot,
          createdAt,
          items: items.map((item) => ({
            title: item.title,
            details: item.overview,
            addedByMe: item.createdBy === me.slot,
          })),
        })),
      }
    }),
    blocksMade: blocks.map(({ createdAt, blocked }) => ({ name: blocked.name, createdAt })),
    reportsMade: reports.map(({ reported, reportedName, ...report }) => ({
      ...report,
      reportedName: reported?.name ?? reportedName,
    })),
  }
}

/** Limpeza diária: órbitas encerradas e convites fechados ou vencidos há mais de 30 dias. */
export async function purgeOldOrbits(now = Date.now()) {
  const cutoff = exportCutoff(now)
  const db = getDb()
  const orbits = await db.orbit.deleteMany({ where: { status: 'ENDED', endedAt: { lt: cutoff } } })
  const invites = await db.invite.deleteMany({
    where: {
      OR: [{ closedAt: { lt: cutoff } }, { closedAt: null, expiresAt: { lt: cutoff } }],
    },
  })
  return { orbits: orbits.count, invites: invites.count }
}
