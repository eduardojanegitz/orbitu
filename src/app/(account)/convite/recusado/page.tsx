import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { findPageInviter } from '@/modules/orbits/page-invite'
import { InviterSafety } from '@/modules/orbits/ui/received-invite'
import { Step } from '@/ui/step'

export async function generateMetadata() {
  return { title: (await getTranslations('inviteReceived'))('declinedTitle') }
}

export default async function DeclinedInvitePage() {
  const inviter = await findPageInviter()
  const t = await getTranslations('inviteReceived')
  return (
    <Step focus title={t('declinedTitle')}>
      <p>{t('declined')}</p>
      <Link className="justify-self-start py-3" href="/">
        {t('home')}
      </Link>
      {inviter && <InviterSafety name={inviter.name} />}
    </Step>
  )
}
