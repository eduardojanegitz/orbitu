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
  /** Universos do TMDB, sincronização, publicação e categorias (ADR 0038). */
  catalog: ['EDITOR'],
  /** Números agregados, saúde e consumo, sem pessoa nenhuma (ADR 0040). */
  metrics: ROLES,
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

export const KINDS = ['TV_SERIES', 'MOVIE_COLLECTION'] as const
/** Listas prontas, uma de cada, sem busca: as do TMDB e as escritas por nós (ADR 0049). */
export const LIST_KINDS = [
  'MOVIE_PICKS',
  'SERIES_PICKS',
  'TRIPS',
  'FOODS',
  'OUTINGS',
  'GAMES',
] as const
const name = z.string().trim().min(2).max(40)

export const searchSchema = z.object({
  kind: z.enum(KINDS),
  query: z.string().trim().min(2).max(80),
})
export const addSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.enum(KINDS), tmdbId: z.number().int().positive() }),
  z.object({ kind: z.enum(LIST_KINDS), tmdbId: z.undefined().optional() }),
])
export const publishSchema = z.object({ published: z.boolean() })
export const assignSchema = z.object({ categoryId: z.uuid().nullable() })
export const categorySchema = z.object({ name })
export const moveSchema = z.object({ direction: z.enum(['up', 'down']) })

export const roleChangeSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  role: z.enum(ROLES),
  granted: z.boolean(),
  reason,
})
