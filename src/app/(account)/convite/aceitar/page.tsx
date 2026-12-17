import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { previewInvite } from '@/modules/orbits/invites'
import { readPageInvite } from '@/modules/orbits/page-invite'
import { InviteDecision, UnavailableInvite } from '@/modules/orbits/ui/received-invite'
import { buttonClass } from '@/ui/button'
import { Mascot } from '@/ui/mascots/mascot'
import { Step } from '@/ui/step'

export async function generateMetadata() {
  return { title: (await getTranslations('inviteReceived'))('pageTitle') }
}

export default async function ReceivedInvitePage() {
  const { user, token } = await readPageInvite()
  const invite = await previewInvite(token, user?.id)
  if (!invite) return <UnavailableInvite />
  const t = await getTranslations('inviteReceived')
  if (invite.own)
    return (
      <Step title={t('ownTitle')}>
        <p>{t('own')}</p>
        <Link className={buttonClass('primary')} href="/orbitas">
          {t('myOrbits')}
        </Link>
      </Step>
    )
  const name = invite.host
  return (
    <Step title={user ? t('title', { name }) : t('guestTitle', { name })}>
      <div className="flex w-64">
        <Mascot kind="planet" className="w-1/2" />
        <Mascot kind="star" className="w-1/2" />
      </div>
      <p>{user ? t('body', { name }) : t('guestBody')}</p>
      <InviteDecision inviteId={invite.id} signedIn={!!user} />
    </Step>
  )
}
