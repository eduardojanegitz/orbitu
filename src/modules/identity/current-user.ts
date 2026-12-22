import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { getAuth } from './auth'
import { TERMS_VERSION } from './rules'

/** A identidade vem sempre da sessão, nunca de um id enviado pelo cliente. */
export async function findCurrentUser(requestHeaders: Headers) {
  const session = await getAuth().api.getSession({ headers: requestHeaders })
  if (!session) return null
  const db = getDb()
  const userId = session.user.id
  // Juntas: cada ida ao banco em fila atrasa todas as telas.
  const [user, accounts] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        theme: true,
        reduceMotion: true,
        hideSpoilers: true,
        sound: true,
        haptics: true,
        notifyMatches: true,
        notifyMessages: true,
        notifyReminders: true,
        twoFactorEnabled: true,
        ageConfirmedAt: true,
        termsAcceptedAt: true,
        termsVersion: true,
        suspendedAt: true,
      },
    }),
    db.account.findMany({ where: { userId }, select: { providerId: true } }),
  ])
  // Suspender apaga as sessões; isto cobre uma que nascesse no mesmo instante.
  if (!user || user.suspendedAt) return null
  const providers = accounts.map((account) => account.providerId)
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    theme: user.theme,
    reduceMotion: user.reduceMotion,
    hideSpoilers: user.hideSpoilers,
    sound: user.sound,
    haptics: user.haptics,
    notifyMatches: user.notifyMatches,
    notifyMessages: user.notifyMessages,
    notifyReminders: user.notifyReminders,
    twoFactorEnabled: user.twoFactorEnabled,
    hasPassword: providers.includes('credential'),
    hasGoogle: providers.includes('google'),
    registered: !!user.ageConfirmedAt && !!user.termsAcceptedAt,
    /** Aceitou um texto que já mudou: antes de seguir, lê e aceita o novo (ADR 0047). */
    outdated: !!user.termsAcceptedAt && user.termsVersion !== TERMS_VERSION,
    sessionId: session.session.id,
    sessionStartedAt: new Date(session.session.createdAt),
  }
}

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof findCurrentUser>>>

export const getCurrentUser = cache(async () => findCurrentUser(await headers()))

type Allowed = {
  /** Sem idade e termos: só a rota que completa o cadastro. */
  incomplete?: boolean
  /** Com o aceite vencido: só aceitar, baixar os dados, excluir a conta e desligar os avisos. */
  outdated?: boolean
}

/** O que falta à pessoa antes de usar o app, e a tela que resolve. */
export const pendingStep = (user: CurrentUser) =>
  !user.registered ? '/completar-cadastro' : user.outdated ? '/aceite' : null

/** Para páginas: leva à entrada, ao cadastro incompleto ou ao aceite do texto novo. */
export async function requirePageUser({ outdated = false }: Pick<Allowed, 'outdated'> = {}) {
  const user = await getCurrentUser()
  if (!user) redirect('/entrar')
  const step = pendingStep(user)
  if (step && !(outdated && step === '/aceite')) redirect(step)
  return user
}

/** Para a API: as mesmas exigências, em forma de recusa. */
export async function requireApiUser(
  request: Request,
  { incomplete = false, outdated = false }: Allowed = {},
) {
  const user = await findCurrentUser(request.headers)
  if (!user) throw new HttpError(401, 'UNAUTHORIZED')
  if (!user.registered && !incomplete) throw new HttpError(403, 'REGISTRATION_INCOMPLETE')
  if (user.outdated && !outdated) throw new HttpError(403, 'TERMS_CHANGED')
  return user
}
