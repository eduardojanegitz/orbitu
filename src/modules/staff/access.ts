import { notFound } from 'next/navigation'
import { cache } from 'react'
import { getAuth } from '@/modules/identity/auth'
import { getCurrentUser, requireApiUser, type CurrentUser } from '@/modules/identity/current-user'
import { getDb } from '@/platform/db'
import { assertSameOrigin, handle, HttpError, json } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { audit } from './audit'
import { can, ENTRY_HOURS, type Permission, type Role } from './rules'

export type Staff = CurrentUser & { roles: Role[] }

const ENTRY_MS = ENTRY_HOURS * 60 * 60 * 1000
/** Cinco códigos errados em 15 minutos fecham a porta, por conta e não por aparelho. */
const CODES = { name: 'staff-code', max: 5, windowSeconds: 15 * 60 }

/**
 * Quem pode chegar à porta do painel: tem papel, senha e segundo fator. Para qualquer outra
 * pessoa, inclusive sem sessão, o painel não existe (ADR 0036).
 */
async function findStaff(user: CurrentUser | null): Promise<Staff | null> {
  if (!user?.registered || user.outdated || !user.twoFactorEnabled || !user.hasPassword) return null
  const rows = await getDb().staffRole.findMany({
    where: { userId: user.id },
    select: { role: true },
    orderBy: { role: 'asc' },
  })
  return rows.length ? { ...user, roles: rows.map(({ role }) => role) } : null
}

/** Esta sessão passou pelo código do autenticador há menos de 12 horas. */
async function entered(sessionId: string) {
  const entry = await getDb().staffEntry.findUnique({ where: { sessionId } })
  return !!entry && Date.now() - entry.verifiedAt.getTime() < ENTRY_MS
}

/** Para o layout do painel: 404 a quem não tem papel; diz se ainda falta o código. */
export const getPanelVisitor = cache(async () => {
  const staff = await findStaff(await getCurrentUser())
  if (!staff) notFound()
  return { staff, entered: await entered(staff.sessionId) }
})

/** O layout da seção e a página rodam juntos: a recusa é anotada uma vez por pedido. */
const denyOnce = cache((actorId: string, permission: Permission) =>
  audit({ actorId, action: 'panel.denied', detail: permission, refused: true }),
)

/** Para cada página do painel: 404 sem o código ou sem a permissão. */
export async function requireStaffPage(permission: Permission = 'panel') {
  const { staff, entered } = await getPanelVisitor()
  if (!entered) notFound()
  if (!can(staff.roles, permission)) {
    await denyOnce(staff.id, permission)
    notFound()
  }
  return staff
}

/**
 * Layout de cada seção: confere a permissão antes do esqueleto de carregamento, para a recusa sair
 * como 404 de verdade, e não como 200 com a tela de "não encontrado" (ADR 0041). Sem o código da
 * entrada, o layout do painel já mostra a porta.
 */
export async function guardSection(permission: Permission) {
  const { entered } = await getPanelVisitor()
  if (entered) await requireStaffPage(permission)
}

/** Os papéis entram na exportação da própria conta. O registro, não: ele cita outras pessoas. */
export const exportStaff = async (userId: string) => ({
  staffRoles: await getDb().staffRole.findMany({
    where: { userId },
    select: { role: true, createdAt: true },
  }),
})

/**
 * Rota em `/api/admin`. Tudo o que não pode passar responde 404, igual a uma rota inexistente, e
 * a recusa a quem tem papel fica registrada.
 */
export const staffRoute =
  (
    permission: Permission,
    action: (staff: Staff, request: Request, params: Record<string, string>) => Promise<unknown>,
    { entry = false } = {},
  ) =>
  (request: Request, context?: { params: Promise<Record<string, string>> }) =>
    handle(async () => {
      if (request.method !== 'GET') assertSameOrigin(request)
      const user = await requireApiUser(request).catch(() => null)
      const staff = await findStaff(user)
      if (!staff) throw new HttpError(404, 'NOT_FOUND')
      if (!entry && !(await entered(staff.sessionId))) throw new HttpError(404, 'NOT_FOUND')
      if (!can(staff.roles, permission)) {
        await audit({
          actorId: staff.id,
          action: 'panel.denied',
          detail: new URL(request.url).pathname,
          refused: true,
        })
        throw new HttpError(404, 'NOT_FOUND')
      }
      const result = await action(staff, request, (await context?.params) ?? {})
      return result instanceof Response ? result : json(result ?? {})
    })

/** Confere o código do autenticador e abre o painel nesta sessão por 12 horas. */
export async function enterPanel(staff: Staff, code: string, headers: Headers) {
  if (!(await consumeLimit(CODES, staff.id))) {
    await audit({ actorId: staff.id, action: 'panel.enter', detail: 'limit', refused: true })
    throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  }
  const valid = await getAuth()
    .api.verifyTOTP({ headers, body: { code } })
    .then(() => true)
    .catch(() => false)
  if (!valid) {
    await audit({ actorId: staff.id, action: 'panel.enter', detail: 'code', refused: true })
    throw new HttpError(400, 'INVALID_CODE')
  }
  const db = getDb()
  await db.$transaction(async (tx) => {
    await tx.staffEntry.upsert({
      where: { sessionId: staff.sessionId },
      create: { sessionId: staff.sessionId, verifiedAt: new Date() },
      update: { verifiedAt: new Date() },
    })
    await audit({ actorId: staff.id, action: 'panel.enter' }, tx)
  })
}
