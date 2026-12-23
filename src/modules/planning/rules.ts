import { z } from 'zod'
import { isTimeZone } from './time'

export const MAX_YEARS = 2

/** O que a pessoa preenche, no próprio fuso. */
export const planFields = {
  date: z.iso.date(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
}

/** A versão que a pessoa tinha na tela. `null`: não havia plano. */
const revision = z.uuid().nullable()

export const planSchema = z.object({
  itemId: z.uuid(),
  ...planFields,
  timeZone: z.string().max(64).refine(isTimeZone),
  revision,
  remind: z.boolean().default(false),
})
export type PlanInput = z.input<typeof planSchema>

export const cancelSchema = z.object({ itemId: z.uuid(), revision: z.uuid() })
export const experienceSchema = z.object({ itemId: z.uuid(), completed: z.boolean() })

/** O que entra no sorteio: matches sem data, ou os já realizados, para repetir. */
export const drawFilter = {
  season: z.int().min(0).max(100).optional(),
  again: z.boolean().default(false),
}
export const drawSchema = z.strictObject({
  ...drawFilter,
  /** O que já saiu nesta tela, na ordem. Só evita repetição: nada disso é guardado. */
  drawn: z.array(z.uuid()).max(2000).default([]),
})
export type DrawInput = z.input<typeof drawSchema>
