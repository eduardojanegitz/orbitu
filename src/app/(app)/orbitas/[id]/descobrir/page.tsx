import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { currentUniverse } from '@/modules/catalog/choice'
import { getDeck } from '@/modules/discovery/deck'
import { isFiltered, readFilter } from '@/modules/discovery/filter'
import { UniverseBoard } from '@/modules/discovery/ui/universe-board'
import { Discover } from '@/modules/discovery/ui/discover'
import { UniverseFilter } from '@/modules/discovery/ui/universe-filter'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { buttonClass } from '@/ui/button'
import { SwitchIcon } from '@/ui/icons'
import { LinkPending } from '@/ui/link-pending'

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
          universe.seasons.length + universe.tags.length
            ? 'grid grid-cols-[1.35fr_1fr] sm:flex sm:justify-between'
            : 'flex'
        }`}
      >
        {/* O nome do universo é o botão que troca, para o card caber na primeira tela. */}
        <h1 className="sr-only">{universe.name}</h1>
        <Link className={`${buttonClass()} universe-switch`} href={`${orbitPath}/explorar`}>
          <span>{universe.name}</span>
          <span className="sr-only">, {t('switch')}</span>
          <SwitchIcon />
          <LinkPending corner />
        </Link>
        <UniverseFilter
          path={path}
          seasons={universe.seasons}
          tags={universe.tags}
          filter={filter}
          compact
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
