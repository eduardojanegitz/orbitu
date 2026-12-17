import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/modules/identity/current-user'
import { INVITE_COOKIE } from './invite-cookie'
import { findInviter } from './invites'

/** Para páginas do convite recebido. Quem entrou sem completar o cadastro faz isso antes. */
export async function readPageInvite() {
  const user = await getCurrentUser()
  if (user && !user.registered) redirect('/completar-cadastro')
  return { user, token: (await cookies()).get(INVITE_COOKIE)?.value }
}

export async function findPageInviter() {
  const { user, token } = await readPageInvite()
  return user && findInviter(token, user.id)
}
