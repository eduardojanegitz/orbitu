import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { getMatches } from '@/modules/discovery/matches'
import { ItemRow } from '@/modules/discovery/ui/item-row'
import { RefreshOnReturn } from '@/modules/discovery/ui/refresh-on-return'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { buttonClass } from '@/ui/button'
import { Mascot } from '@/ui/mascots/mascot'

export async function generateMetadata() {
  return { title: (await getTranslations('discover'))('ours.title') }
}

export default async function OursPage({ params }: PageProps<'/orbitas/[id]/nossos'>) {
  const { user, access } = await requirePageOrbit((await params).id)
  const t = await getTranslations('discover')
  const [orbit, matches] = await Promise.all([getOrbit(access), getMatches(access)])
  const path = `/orbitas/${orbit.id}`
  const [active, inactive] = [true, false].map((is) =>
    matches.filter((match) => match.active === is),
  )
  return (
    <div className="grid gap-4">
      <RefreshOnReturn />
      <Link className="justify-self-start py-1" href={path}>
        {t('orbit', { name: orbit.other })}
      </Link>
      <h1 className="text-(length:--text-heading)">{t('ours.title')}</h1>
      {active!.length > 0 ? (
        <>
          <p>{t('ours.body')}</p>
          <section aria-label={t('ours.active')}>
            <h2 className="sr-only">{t('ours.active')}</h2>
            <ul>
              {active!.map((match) => (
                <ItemRow level="h3" key={match.id} item={match} hideSpoilers={user.hideSpoilers} />
              ))}
            </ul>
          </section>
        </>
      ) : (
        <div className="empty">
          <div className="duo">
            <Mascot kind="planet" />
            <Mascot kind="star" />
          </div>
          <p className="max-w-[52ch]">{t(orbit.active ? 'ours.empty' : 'ours.pending')}</p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link
          className={buttonClass(active!.length ? 'default' : 'primary')}
          href={`${path}/descobrir`}
        >
          {t('discover')}
        </Link>
        {!orbit.active && (
          <Link className="py-3" href={path}>
            {t('seeInvite')}
          </Link>
        )}
      </div>
      {inactive!.length > 0 && (
        <section className="mt-6 grid gap-4">
          <h2 className="text-(length:--text-title)">{t('ours.inactive')}</h2>
          <ul>
            {inactive!.map((match) => (
              <ItemRow
                level="h3"
                key={match.id}
                item={match}
                hideSpoilers={user.hideSpoilers}
                inactive
              >
                <p className="text-(length:--text-sm)">{t('ours.ended')}</p>
              </ItemRow>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
