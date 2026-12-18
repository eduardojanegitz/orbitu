import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { getUniverse } from '@/modules/catalog/universes'
import { getOwnVotes } from '@/modules/discovery/own-votes'
import { SeasonFilter } from '@/modules/discovery/ui/season-filter'
import { VoteList } from '@/modules/discovery/ui/vote-list'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { buttonClass } from '@/ui/button'

export async function generateMetadata() {
  return { title: (await getTranslations('discover'))('votes.page') }
}

export default async function VotesPage({
  params,
  searchParams,
}: PageProps<'/orbitas/[id]/votos'>) {
  const { user, access } = await requirePageOrbit((await params).id)
  const t = await getTranslations('discover')
  const [orbit, universe] = await Promise.all([getOrbit(access), getUniverse('friends')])
  const seasons = universe?.seasons ?? []
  const asked = Number((await searchParams).temporada)
  const season = seasons.includes(asked) ? asked : undefined
  const votes = await getOwnVotes(access, 'friends', { season })
  const orbitPath = `/orbitas/${orbit.id}`
  const none = !votes.length && season === undefined
  return (
    <div className="grid gap-4">
      <Link className="justify-self-start py-1" href={`${orbitPath}/descobrir`}>
        {t('back')}
      </Link>
      <h1 className="text-(length:--text-heading)">{t('votes.page')}</h1>
      <p>{t('votes.body')}</p>
      {!none && (
        <div className="justify-self-start">
          <SeasonFilter path={`${orbitPath}/votos`} seasons={seasons} season={season} />
        </div>
      )}
      {votes.length ? (
        <VoteList
          orbitId={orbit.id}
          other={orbit.other}
          active={orbit.active}
          hideSpoilers={user.hideSpoilers}
          votes={votes}
        />
      ) : (
        <p>{none ? t('votes.empty') : t('votes.emptySeason', { season: season! })}</p>
      )}
      {none && (
        <Link
          className={`${buttonClass('primary')} justify-self-start`}
          href={`${orbitPath}/descobrir`}
        >
          {t('discover')}
        </Link>
      )}
    </div>
  )
}
