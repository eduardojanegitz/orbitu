import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { getMatches } from '@/modules/discovery/matches'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { eligible } from '@/modules/planning/surprise'
import { Surprise } from '@/modules/planning/ui/surprise'
import { buttonClass } from '@/ui/button'
import { Mascot } from '@/ui/mascots/mascot'

export async function generateMetadata() {
  return { title: (await getTranslations('surprise'))('title') }
}

export default async function SurprisePage({ params }: PageProps<'/orbitas/[id]/nossos/surpresa'>) {
  const { id } = await params
  const { user, access } = await requirePageOrbit(id)
  const [t, tp, matches] = await Promise.all([
    getTranslations('surprise'),
    getTranslations('planning'),
    getMatches(access),
  ])
  const seasons = (again: boolean) => eligible(matches, { again }).map(({ season }) => season ?? 0)
  const [fresh, seen] = [seasons(false), seasons(true)]
  const path = `/orbitas/${access.orbitId}`
  return (
    <div className="grid gap-6">
      <Link className="justify-self-start py-1" href={`${path}/nossos`}>
        {tp('back')}
      </Link>
      <div className="grid gap-2">
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p className="max-w-[60ch]">{t('about')}</p>
      </div>
      {fresh.length + seen.length > 0 ? (
        <Surprise
          orbitId={access.orbitId}
          hideSpoilers={user.hideSpoilers}
          fresh={fresh}
          seen={seen}
        />
      ) : (
        <div className="empty">
          <div className="duo">
            <Mascot kind="planet" pose="wait" />
            <Mascot kind="star" pose="wait" />
          </div>
          <p className="max-w-[52ch]">
            {t(matches.some(({ active }) => active) ? 'allPlanned' : 'empty')}
          </p>
          <Link className={buttonClass('primary')} href={`${path}/descobrir`}>
            {t('discover')}
          </Link>
        </div>
      )}
    </div>
  )
}
