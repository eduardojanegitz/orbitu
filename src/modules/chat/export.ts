import { exportCutoff } from '@/modules/orbits/departure'
import { getDb } from '@/platform/db'

/** As conversas da pessoa, inteiras: são dos dois. A leitura da outra pessoa nunca entra. */
export async function exportConversations(userId: string) {
  const members = await getDb().orbitMember.findMany({
    where: { userId, orbit: { OR: [{ endedAt: null }, { endedAt: { gte: exportCutoff() } }] } },
    select: {
      slot: true,
      readSeq: true,
      orbitId: true,
      orbit: {
        select: {
          messages: {
            select: {
              seq: true,
              kind: true,
              slot: true,
              text: true,
              planAt: true,
              createdAt: true,
              reactions: { select: { slot: true, reaction: true } },
              match: { select: { item: { select: { title: true, originalTitle: true } } } },
            },
            orderBy: { seq: 'asc' },
          },
        },
      },
    },
    orderBy: { orbitId: 'asc' },
  })
  return {
    conversations: members
      .filter(({ orbit }) => orbit.messages.length)
      .map(({ slot: me, readSeq, orbitId, orbit }) => {
        const who = (slot: string) => (slot === me ? 'me' : 'other')
        return {
          orbitId,
          readUpTo: readSeq,
          messages: orbit.messages.map(
            ({ seq, kind, slot, text, planAt, createdAt, reactions, match }) => ({
              position: seq,
              kind,
              from: slot ? who(slot) : 'orbitu',
              ...(kind === 'TEXT' ? { text, deleted: text === null } : {}),
              ...(match ? { title: match.item.title ?? match.item.originalTitle } : {}),
              ...(planAt ? { plannedFor: planAt } : {}),
              // A hora do card de match diria quando alguém votou.
              ...(kind === 'MATCH' ? {} : { sentAt: createdAt }),
              reactions: reactions.map(({ slot, reaction }) => ({ from: who(slot), reaction })),
            }),
          ),
        }
      }),
  }
}
