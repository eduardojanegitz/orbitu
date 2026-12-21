import { z } from 'zod'
import { plainText } from '@/platform/text'
import { COVERS } from '@/ui/cover-names'

// Compartilhado entre formulário e servidor: sem segredos nem acesso ao banco (ADR 0039).
export const ORBIT_UNIVERSES_MAX = 10
export const LIST_ITEMS_MAX = 500
export const NAME_MAX = 80
export const DESCRIPTION_MAX = 500

const name = plainText(NAME_MAX).pipe(z.string().min(1))
const description = plainText(DESCRIPTION_MAX).default('')

export const universeSchema = z.object({ name, description, cover: z.enum(COVERS) })
export const editUniverseSchema = universeSchema.extend({ universeId: z.uuid() })
export const universeIdSchema = z.object({ universeId: z.uuid() })

export const itemSchema = z.object({ universeId: z.uuid(), title: name, description })
export const editItemSchema = z.object({ itemId: z.uuid(), title: name, description })
export const itemIdSchema = z.object({ itemId: z.uuid() })
export const moveSchema = z.object({ itemId: z.uuid(), direction: z.enum(['up', 'down']) })
