import { readEnv } from '@/platform/env'

// Um dia, como o link de confirmação de e-mail: quem recebe o convite pode criar a conta no caminho.
const MAX_AGE = 24 * 60 * 60

export const INVITE_COOKIE = 'orbitu_invite'

export function inviteCookie(token: string) {
  const secure = readEnv().APP_URL.startsWith('https://') ? '; Secure' : ''
  const age = token ? MAX_AGE : 0
  return `${INVITE_COOKIE}=${token}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Lax${secure}`
}

export const readInviteCookie = ({ headers }: { headers: Headers }) =>
  headers
    .get('cookie')
    ?.split('; ')
    .find((pair) => pair.startsWith(`${INVITE_COOKIE}=`))
    ?.slice(INVITE_COOKIE.length + 1)
