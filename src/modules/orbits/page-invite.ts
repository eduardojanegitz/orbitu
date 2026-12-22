import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getCurrentUser, pendingStep } from '@/modules/identity/current-user'
import { INVITE_COOKIE } from './invite-cookie'
import { findInviter } from './invites'

/** Para páginas do convite recebido. Quem deve o cadastro ou o aceite resolve antes. */
export async function readPageInvite() {
  const user = await getCurrentUser()
  const step = user && pendingStep(user)
  if (step) redirect(step)
  return { user, token: (await cookies()).get(INVITE_COOKIE)?.value }
}

export async function findPageInviter() {
  const { user, token } = await readPageInvite()
  return user && findInviter(token, user.id)
}
