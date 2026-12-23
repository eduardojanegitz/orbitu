import { getTranslations } from 'next-intl/server'
import { findPageInviter } from '@/modules/orbits/page-invite'
import { InviterSafety } from '@/modules/orbits/ui/received-invite'
import { Step } from '@/ui/step'
import { BackLink } from '@/ui/links'

export async function generateMetadata() {
  return { title: (await getTranslations('inviteReceived'))('declinedTitle') }
}

export default async function DeclinedInvitePage() {
  const inviter = await findPageInviter()
  const t = await getTranslations('inviteReceived')
  return (
    <Step focus title={t('declinedTitle')}>
      <p>{t('declined')}</p>
      <BackLink href="/">{t('home')}</BackLink>
      {inviter && <InviterSafety name={inviter.name} />}
    </Step>
  )
}
