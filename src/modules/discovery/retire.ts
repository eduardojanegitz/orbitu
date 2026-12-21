import type { Tx } from '@/modules/orbits/access'
import { dropPlan } from '@/modules/planning/plans'

/**
 * Tira de cena um item de universo da órbita que quem criou apagou, com a órbita travada
 * (ADR 0039). Os votos dos dois saem. Sem match, o item sai inteiro e `true` volta. Com match, ele
 * fica inativo como qualquer match desfeito, e o item fica sem texto para o card da conversa.
 * Nada aqui diz a ninguém se houve voto.
 */
export async function retireItem(tx: Tx, itemId: string) {
  await tx.vote.deleteMany({ where: { itemId } })
  const match = await tx.match.findFirst({
    where: { itemId },
    select: { id: true, status: true, experience: true },
  })
  if (!match) {
    await tx.item.delete({ where: { id: itemId } })
    return true
  }
  if (match.status === 'ACTIVE') {
    await tx.match.update({ where: { id: match.id }, data: { status: 'INACTIVE' } })
    // Sem card de plano cancelado: o card do match já mostra que ele deixou de valer. O que foi
    // realizado continua registrado.
    if (match.experience === 'PLANNED') await dropPlan(tx, match.id)
  }
  await tx.item.update({
    where: { id: itemId },
    data: {
      title: null,
      originalTitle: '',
      overview: null,
      originalOverview: null,
      position: null,
      removedAt: new Date(),
    },
  })
  return false
}
