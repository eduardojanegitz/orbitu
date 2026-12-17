import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { requirePageUser } from '@/modules/identity/current-user'
import { INVITE_COOKIE } from '@/modules/orbits/invite-cookie'
import { previewInvite } from '@/modules/orbits/invites'

/** Destino depois de entrar: volta ao convite que trouxe a pessoa, se ele ainda valer. */
export default async function ContinuePage() {
  const user = await requirePageUser()
  const invite = await previewInvite((await cookies()).get(INVITE_COOKIE)?.value, user.id)
  redirect(invite && !invite.own ? '/convite/aceitar' : '/orbitas')
}
