import { z } from 'zod'
import { plainText } from '@/platform/text'
import { nameSchema } from '@/modules/identity/rules'

// Compartilhado entre formulário e servidor: sem segredos nem acesso ao banco.
export const ORBIT_TYPES = ['COUPLE', 'FRIENDS', 'FAMILY', 'CUSTOM'] as const
export const REPORT_REASONS = [
  'HARASSMENT',
  'CONTENT',
  'IMPERSONATION',
  'UNDERAGE',
  'OTHER',
] as const
export const DETAILS_MAX = 1000
export const EXCERPTS_MAX = 10
export const INVITE_DAYS = 7

export const orbitSchema = z.object({ type: z.enum(ORBIT_TYPES), nickname: nameSchema })
export const reportSchema = z.object({
  reason: z.enum(REPORT_REASONS),
  details: plainText(DETAILS_MAX).default(''),
  /** Mensagens e textos dos universos da outra pessoa, escolhidos um a um. */
  messages: z.array(z.uuid()).max(EXCERPTS_MAX).default([]),
})

/** 32 símbolos, sem I, L, O e U, para ditar e copiar à mão. */
export const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

/** Aceita minúsculas, espaços, sem traços, sem "ORB" e as trocas comuns de letra por número. */
export const codeSchema = z
  .string()
  .max(40)
  .transform((text) =>
    text
      .toUpperCase()
      .replace(/[^0-9A-Z]/g, '')
      .replace(/^ORB(?=.{8}$)/, '')
      .replace(/O/g, '0')
      .replace(/[IL]/g, '1'),
  )
  .pipe(z.string().regex(/^[0-9A-HJKMNP-TV-Z]{8}$/))

export const formatCode = (code: string) => `ORB-${code.slice(0, 4)}-${code.slice(4)}`
