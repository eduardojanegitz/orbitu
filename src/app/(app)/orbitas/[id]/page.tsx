import Link from 'next/link'
import { getFormatter, getTranslations } from 'next-intl/server'
import type { CurrentUser } from '@/modules/identity/current-user'
import type { OrbitAccess } from '@/modules/orbits/access'
import { getOpenInvite } from '@/modules/orbits/invites'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { formatCode } from '@/modules/orbits/rules'
import { InvitePanel, RenewInviteButton } from '@/modules/orbits/ui/invite-panel'
import { BlockButton, DiscardButton, EndButton } from '@/modules/orbits/ui/orbit-actions'
import { readEnv } from '@/platform/env'
import { buttonClass } from '@/ui/button'
import { OrbitChip } from '@/ui/navigation'
import { BackToOrbits } from '../back-link'

export async function generateMetadata() {
  return { title: (await getTranslations('orbits'))('one') }
}

type Orbit = Awaited<ReturnType<typeof getOrbit>>

async function Pending({ access, orbit }: { access: OrbitAccess; orbit: Orbit }) {
  const t = await getTranslations('orbits.invite')
  const format = await getFormatter()
  const invite = await getOpenInvite(access)
  return (
    <>
      <h1 className="text-(length:--text-heading)">
        {invite ? t('title', { name: orbit.other }) : t('noneTitle')}
      </h1>
      {invite ? (
        <>
          <p className="max-w-[60ch]">{t('body')}</p>
          <InvitePanel
            id={orbit.id}
            url={`${readEnv().APP_URL}/convite#token=${invite.token}`}
            code={formatCode(invite.code)}
            expires={t('expires', {
              date: format.dateTime(invite.expiresAt, { dateStyle: 'long', timeStyle: 'short' }),
            })}
          />
        </>
      ) : (
        <>
          <p>{t('none', { name: orbit.other })}</p>
          <RenewInviteButton id={orbit.id} />
        </>
      )}
      <div className="grid justify-items-start gap-4 border-t-3 border-line pt-6">
        <p>{t('early')}</p>
        <Link className={buttonClass()} href={`/orbitas/${orbit.id}/descobrir`}>
          {t('startVoting')}
        </Link>
        <DiscardButton id={orbit.id} />
      </div>
    </>
  )
}

async function Active({ orbit, me }: { orbit: Orbit; me: CurrentUser }) {
  const t = await getTranslations('orbits')
  const format = await getFormatter()
  const { id, other, otherAvatar, type, activatedAt } = orbit
  return (
    <>
      <div className="grid justify-items-start gap-4">
        <h1 className="text-(length:--text-heading)">{t('label', { name: other })}</h1>
        <OrbitChip
          label={t('active.since', {
            type: t(`types.${type}`),
            date: format.dateTime(activatedAt!, { dateStyle: 'long' }),
          })}
          people={[me, { name: other, avatar: otherAvatar }]}
        />
        <p>{t('active.status')}</p>
        <Link className={buttonClass('primary')} href={`/orbitas/${id}/descobrir`}>
          {t('active.discover')}
        </Link>
        <Link className="py-3" href={`/orbitas/${id}/nossos`}>
          {t('active.ours')}
        </Link>
        <Link className="py-3" href="/treino">
          {t('active.training')}
        </Link>
      </div>
      <section className="grid justify-items-start gap-4 border-t-3 border-line pt-6">
        <h2 className="text-(length:--text-title)">{t('active.manage')}</h2>
        <EndButton id={id} name={other} />
        <BlockButton name={other} path={`/orbits/${id}/block`} />
        <Link className="py-3" href={`/orbitas/${id}/denunciar`}>
          {t('report.open', { name: other })}
        </Link>
      </section>
    </>
  )
}

export default async function OrbitPage({ params }: PageProps<'/orbitas/[id]'>) {
  const { user, access } = await requirePageOrbit((await params).id)
  const orbit = await getOrbit(access)
  return (
    <>
      <BackToOrbits />
      <div className="grid gap-6">
        {orbit.active ? (
          <Active orbit={orbit} me={user} />
        ) : (
          <Pending access={access} orbit={orbit} />
        )}
      </div>
    </>
  )
}
