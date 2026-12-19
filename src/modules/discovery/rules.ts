import { z } from 'zod'

export const VOTE_VALUES = ['LIKE', 'DISLIKE', 'MAYBE'] as const

export const voteSchema = z.object({
  itemId: z.uuid(),
  value: z.enum(VOTE_VALUES),
  /** A pessoa confirmou que este voto desfaz um match (regra 19). */
  endMatch: z.boolean().default(false),
  /** E que, com ele, o plano marcado cai. */
  endPlan: z.boolean().default(false),
})
/** O que se envia: as confirmações são opcionais. */
export type VoteInput = z.input<typeof voteSchema>

export const favoriteSchema = z.object({ itemId: z.uuid(), favorite: z.boolean() })

/** Ao convidar outra pessoa com votos já dados (regra 9). */
export const renewSchema = z.object({ votes: z.enum(['keep', 'delete']).optional() })
export type VotesChoice = z.infer<typeof renewSchema>['votes']

/** Sem item: todos os da lista. */
export const seenSchema = z.strictObject({ itemId: z.uuid().optional() })
