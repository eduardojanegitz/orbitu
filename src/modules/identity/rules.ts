import { z } from 'zod'
import { AVATARS } from '@/ui/avatar-names'
import { THEME_PREFERENCES } from '@/ui/theme'

// Compartilhado entre formulário e servidor: sem segredos nem acesso ao banco.
export const PASSWORD_MIN = 12
export const PASSWORD_MAX = 128
export const NAME_MAX = 40

/** Muda quando o texto mudar de sentido. Provisória até a consulta jurídica (ADR 0010). */
export const TERMS_VERSION = 'teste-fechado-2026-12'

// Controles e marcas de direção permitiriam embaralhar o texto ao redor do nome.
const UNSAFE = /[\p{Cc}‎‏‪-‮⁦-⁩]/u

export const nameSchema = z
  .string()
  .trim()
  .min(1)
  .max(NAME_MAX)
  .refine((name) => !UNSAFE.test(name))

/** Ponto único da checagem de idade: outro método entraria aqui. */
export const agreementSchema = z.object({
  ageConfirmed: z.literal(true),
  termsAccepted: z.literal(true),
})

export const agreementNow = () => {
  const now = new Date()
  return { ageConfirmedAt: now, termsAcceptedAt: now, termsVersion: TERMS_VERSION }
}

export const profileSchema = z.object({ name: nameSchema, avatar: z.enum(AVATARS).nullable() })

export const preferencesSchema = z
  .strictObject({
    theme: z.enum(THEME_PREFERENCES),
    reduceMotion: z.boolean(),
    hideSpoilers: z.boolean(),
    sound: z.boolean(),
    haptics: z.boolean(),
    notifyMatches: z.boolean(),
    notifyMessages: z.boolean(),
    notifyReminders: z.boolean(),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0)
