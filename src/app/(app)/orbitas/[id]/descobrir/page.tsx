import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { currentUniverse } from '@/modules/catalog/choice'
import { UniversePicker } from '@/modules/catalog/ui/universe-picker'
import { getDeck } from '@/modules/discovery/deck'
import { Discover } from '@/modules/discovery/ui/discover'
import { SeasonFilter } from '@/modules/discovery/ui/season-filter'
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
  const asked = Number((await searchParams).temporada)
  const season = universe?.seasons.includes(asked) ? asked : undefined
  if (!universe)
    return (
      <div className="grid gap-4">
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p>{t('noCatalog')}</p>
      </div>
    )
  return (
    // Sobe o conteúdo: card e botões precisam caber juntos na primeira tela.
    <div className="-mt-5 grid gap-2 lg:-mt-4">
      <div
        className={`relative z-1 gap-x-4 gap-y-2 ${
          universe.choices.length > 1 && universe.seasons.length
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
        {universe.seasons.length > 0 && (
          <SeasonFilter
            path={path}
            seasons={universe.seasons}
            season={season}
            compact={universe.choices.length > 1}
          />
        )}
      </div>
      <Discover
        key={`${universe.id}:${season ?? 'all'}`}
        orbitId={orbit.id}
        path={orbitPath}
        other={orbit.other}
        active={orbit.active}
        hideSpoilers={user.hideSpoilers}
        season={season}
        initial={await getDeck(access, universe.id, season)}
      />
      {!orbit.active && (
        <p className="notice mt-4">
          {t('waiting')} <Link href={orbitPath}>{t('seeInvite')}</Link>
        </p>
      )}
    </div>
  )
}
