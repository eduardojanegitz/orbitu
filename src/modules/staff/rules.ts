import { z } from 'zod'

// Compartilhado entre tela e servidor: sem segredos nem acesso ao banco.
export const ROLES = ['OPERATIONS', 'EDITOR', 'MODERATION', 'ADMINISTRATION'] as const
export type Role = (typeof ROLES)[number]

/**
 * A matriz aprovada no plano da Fase 05. Cada entrega acrescenta as suas permissões; nenhuma delas
 * alcança votos, favoritos, conversas, planetas ou universos da órbita.
 */
export const PERMISSIONS = {
  /** Abrir o painel e ver o próprio registro. */
  panel: ROLES,
  manageRoles: ['ADMINISTRATION'],
  readWholeAudit: ['ADMINISTRATION'],
} as const satisfies Record<string, readonly Role[]>
export type Permission = keyof typeof PERMISSIONS

export const can = (roles: readonly Role[], permission: Permission) =>
  roles.some((role) => (PERMISSIONS[permission] as readonly Role[]).includes(role))

/** Validade do código do autenticador na entrada do painel. */
export const ENTRY_HOURS = 12
export const REASON_MAX = 300

export const codeSchema = z.object({
  code: z
    .string()
    .transform((code) => code.replace(/\s/g, ''))
    .pipe(z.string().regex(/^\d{6}$/)),
})

export const roleChangeSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  role: z.enum(ROLES),
  granted: z.boolean(),
  reason: z.string().trim().min(10).max(REASON_MAX),
})
