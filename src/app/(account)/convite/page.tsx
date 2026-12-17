import { getTranslations } from 'next-intl/server'
import { OpenInvite } from '@/modules/orbits/ui/received-invite'

export async function generateMetadata() {
  return { title: (await getTranslations('inviteReceived'))('opening') }
}

export default function InvitePage() {
  return <OpenInvite />
}
