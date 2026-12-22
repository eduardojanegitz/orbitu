import { findCurrentUser, pendingStep } from '@/modules/identity/current-user'
import { readInviteCookie } from '@/modules/orbits/invite-cookie'
import { previewInvite } from '@/modules/orbits/invites'
import { readEnv } from '@/platform/env'
import { MOTION_COOKIE, motionValue } from '@/ui/motion'
import { HAPTICS_COOKIE, onValue, SOUND_COOKIE } from '@/ui/sound'
import { preferenceCookie } from '@/ui/preference-cookie'
import { THEME_COOKIE } from '@/ui/theme'

/**
 * Destino depois de entrar. Quem veio por um convite volta a ele, sem passar pelo treino. Quem
 * acabou de criar a conta (`?novo`) começa pelo treino. Não guardamos se a pessoa treinou.
 */
async function destination(request: Request, userId: string) {
  const invite = await previewInvite(readInviteCookie(request), userId)
  if (invite && !invite.own) return '/convite/aceitar'
  return new URL(request.url).searchParams.has('novo') ? '/treino' : '/orbitas'
}

export async function GET(request: Request) {
  const { APP_URL } = readEnv()
  const go = (path: string, headers = new Headers()) => {
    headers.set('Location', APP_URL + path)
    headers.set('Cache-Control', 'private, no-store')
    return new Response(null, { status: 303, headers })
  }
  const user = await findCurrentUser(request.headers)
  if (!user) return go('/entrar')
  const step = pendingStep(user)
  if (step) return go(step)
  // As preferências da conta passam a valer neste aparelho.
  const headers = new Headers()
  const remember = (name: string, value: string) =>
    headers.append('Set-Cookie', preferenceCookie(name, value, APP_URL.startsWith('https://')))
  if (user.theme) remember(THEME_COOKIE, user.theme)
  if (user.reduceMotion !== null) remember(MOTION_COOKIE, motionValue(user.reduceMotion))
  // Sempre: outra conta pode ter ligado o som neste aparelho.
  remember(SOUND_COOKIE, onValue(user.sound))
  remember(HAPTICS_COOKIE, onValue(user.haptics))
  return go(await destination(request, user.id), headers)
}
