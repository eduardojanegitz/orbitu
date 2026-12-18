import { z } from 'zod'
import { plainText } from '@/platform/text'

// Compartilhado entre a tela e o servidor.
export const TEXT_MAX = 2000
export const PAGE_SIZE = 30

export const REACTIONS = {
  LOVE: '❤️',
  LAUGH: '😂',
  WOW: '😮',
  SAD: '😢',
  YES: '👍',
  FIRE: '🔥',
} as const
export type ReactionName = keyof typeof REACTIONS
export const REACTION_NAMES = Object.keys(REACTIONS) as ReactionName[]

export const textSchema = plainText(TEXT_MAX).pipe(z.string().min(1))
export const sendSchema = z.object({ clientId: z.uuid(), text: textSchema })
export const messageSchema = z.object({ id: z.uuid() })
export const reactSchema = messageSchema.extend({ reaction: z.enum(REACTION_NAMES).nullable() })
export const readSchema = z.object({
  seq: z
    .int()
    .min(1)
    .max(2 ** 31 - 1),
})

const position = z.coerce
  .number()
  .int()
  .min(1)
  .max(2 ** 31 - 1)
/** `before`: mais antigas que esta. `from`: desta em diante, para atualizar o que está na tela. */
export const rangeSchema = z.union([
  z.strictObject({ before: position }),
  z.strictObject({ from: position }),
  z.strictObject({}),
])
export type Range = z.infer<typeof rangeSchema>
