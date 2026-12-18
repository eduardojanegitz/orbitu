import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { getUniverse } from '@/modules/catalog/universes'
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
  const [orbit, universe] = await Promise.all([getOrbit(access), getUniverse('friends')])
  const orbitPath = `/orbitas/${orbit.id}`
  const path = `${orbitPath}/descobrir`
  const asked = Number((await searchParams).temporada)
  const season = universe?.seasons.includes(asked) ? asked : undefined
  const back = (
    <Link className="relative z-1 justify-self-start py-1" href={orbitPath}>
      {t('orbit', { name: orbit.other })}
    </Link>
  )
  if (!universe?.seasons.length)
    return (
      <div className="grid gap-4">
        {back}
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p>{t('noCatalog')}</p>
      </div>
    )
  return (
    // Sobe o conteúdo: card e botões precisam caber juntos na primeira tela.
    <div className="-mt-5 grid gap-2 lg:-mt-8">
      {back}
      <div className="relative z-1 flex items-center justify-between gap-4">
        <h1 className="text-(length:--text-title)">{universe.name}</h1>
        <SeasonFilter path={path} seasons={universe.seasons} season={season} />
      </div>
      <Discover
        key={season ?? 'all'}
        orbitId={orbit.id}
        path={orbitPath}
        other={orbit.other}
        active={orbit.active}
        hideSpoilers={user.hideSpoilers}
        season={season}
        initial={await getDeck(access, 'friends', season)}
      />
      {!orbit.active && (
        <p className="notice mt-4">
          {t('waiting')} <Link href={orbitPath}>{t('seeInvite')}</Link>
        </p>
      )}
    </div>
  )
}
