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
  /** Fila, trechos com motivo, encerrar órbita, suspender e desfazer bloqueio (ADR 0037). */
  moderate: ['MODERATION'],
  /** Ver conta e encerrar sessões. A Moderação só alcança quem está numa denúncia. */
  accounts: ['MODERATION', 'ADMINISTRATION'],
  anyAccount: ['ADMINISTRATION'],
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

const reason = z.string().trim().min(10).max(REASON_MAX)

export const RESOLUTIONS = [
  'NO_ACTION',
  'ACCOUNT_SUSPENDED',
  'ORBIT_ENDED',
  'BLOCK_REMOVED',
] as const

export const reasonSchema = z.object({ reason })
export const resolveSchema = z.object({ resolution: z.enum(RESOLUTIONS), reason })
export const suspendSchema = z.object({ suspended: z.boolean(), reason })
export const unblockSchema = z.object({ blockedId: z.string().min(1).max(100), reason })
export const findSchema = z.object({ email: z.string().trim().toLowerCase().pipe(z.email()) })

export const roleChangeSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  role: z.enum(ROLES),
  granted: z.boolean(),
  reason,
})
