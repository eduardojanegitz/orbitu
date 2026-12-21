import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { currentUniverse } from '@/modules/catalog/choice'
import { UniversePicker } from '@/modules/catalog/ui/universe-picker'
import { getMatches } from '@/modules/discovery/matches'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { eligible } from '@/modules/planning/surprise'
import { Surprise } from '@/modules/planning/ui/surprise'
import { buttonClass } from '@/ui/button'
import { Duo } from '@/ui/poke'

export async function generateMetadata() {
  return { title: (await getTranslations('surprise'))('title') }
}

export default async function SurprisePage({ params }: PageProps<'/orbitas/[id]/nossos/surpresa'>) {
  const { id } = await params
  const { user, access } = await requirePageOrbit(id)
  const [t, tp, universe] = await Promise.all([
    getTranslations('surprise'),
    getTranslations('planning'),
    currentUniverse(access),
  ])
  const matches = universe ? await getMatches(access, universe.id) : []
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
      {universe && (
        <div className="max-w-full min-w-0 justify-self-start">
          <UniversePicker
            orbitId={access.orbitId}
            path={`${path}/nossos/surpresa`}
            current={universe.id}
            choices={universe.choices}
          />
        </div>
      )}
      {fresh.length + seen.length > 0 ? (
        <Surprise
          orbitId={access.orbitId}
          hideSpoilers={user.hideSpoilers}
          fresh={fresh}
          seen={seen}
        />
      ) : (
        <div className="empty">
          <Duo className="duo" pose="wait" />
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
