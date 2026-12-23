import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { currentUniverse } from '@/modules/catalog/choice'
import { UniversePicker } from '@/modules/catalog/ui/universe-picker'
import { getDeck } from '@/modules/discovery/deck'
import { isFiltered, readFilter } from '@/modules/discovery/filter'
import { UniverseBoard } from '@/modules/discovery/ui/universe-board'
import { Discover } from '@/modules/discovery/ui/discover'
import { UniverseFilter } from '@/modules/discovery/ui/universe-filter'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'

export async function generateMetadata() {
  return { title: (await getTranslations('discover'))('title') }
}

export default async function DiscoverPage({
  params,
  searchParams,
}: PageProps<'/orbitas/[id]/descobrir'>) {
  const { user, access } = await requirePageOrbit((await params).id)
  const t = await getTranslations('discover')
  const [orbit, universe] = await Promise.all([getOrbit(access), currentUniverse(access)])
  const orbitPath = `/orbitas/${orbit.id}`
  const path = `${orbitPath}/descobrir`
  const filter = readFilter(universe, await searchParams)
  if (!universe)
    return (
      <div className="grid gap-4">
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p>{t('noCatalog')}</p>
      </div>
    )
  if (universe.undecided)
    return <UniverseBoard access={access} other={orbit.other} universe={universe} />
  return (
    // Sobe o conteúdo: card e botões precisam caber juntos na primeira tela.
    <div className="-mt-5 grid gap-2 lg:-mt-4">
      <div
        className={`relative z-1 gap-x-4 gap-y-2 ${
          universe.choices.length > 1 && universe.seasons.length + universe.tags.length
            ? 'grid grid-cols-2 sm:flex sm:justify-between'
            : 'flex flex-wrap items-center justify-between'
        }`}
      >
        {/* Com mais de um universo, o seletor fica no lugar do título, para o card caber. */}
        <h1
          className={
            universe.choices.length > 1
              ? 'sr-only'
              : 'flex-1 basis-[4em] text-(length:--text-title)'
          }
        >
          {universe.name}
        </h1>
        <UniversePicker
          orbitId={orbit.id}
          path={path}
          current={universe.id}
          choices={universe.choices}
          asTitle
        />
        <UniverseFilter
          path={path}
          seasons={universe.seasons}
          tags={universe.tags}
          filter={filter}
          compact={universe.choices.length > 1}
        />
      </div>
      <Discover
        key={`${universe.id}:${isFiltered(filter) ? (filter.season ?? filter.tag) : 'all'}`}
        orbitId={orbit.id}
        path={orbitPath}
        other={orbit.other}
        active={orbit.active}
        hideSpoilers={user.hideSpoilers}
        filter={filter}
        hasChoice={universe.choices.length > 1}
        initial={await getDeck(access, universe.id, filter)}
      />
      {!orbit.active && (
        <p className="notice mt-4">
          {t('waiting')} <Link href={orbitPath}>{t('seeInvite')}</Link>
        </p>
      )}
    </div>
  )
}
