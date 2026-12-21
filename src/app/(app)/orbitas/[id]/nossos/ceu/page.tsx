import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { currentUniverse } from '@/modules/catalog/choice'
import { UniversePicker } from '@/modules/catalog/ui/universe-picker'
import { getMatches } from '@/modules/discovery/matches'
import { RefreshOnReturn } from '@/modules/discovery/ui/refresh-on-return'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { getPlanets } from '@/modules/planet/planet'
import { buildSky } from '@/modules/planning/sky'
import { OursViews } from '@/modules/planning/ui/ours-views'
import { SkyMap } from '@/modules/planning/ui/sky-map'
import { buttonClass } from '@/ui/button'
import { LinkPending } from '@/ui/link-pending'
import { Duo } from '@/ui/poke'

export async function generateMetadata() {
  return { title: (await getTranslations('sky'))('title') }
}

export default async function SkyPage({
  params,
  searchParams,
}: PageProps<'/orbitas/[id]/nossos/ceu'>) {
  const { access } = await requirePageOrbit((await params).id)
  const [t, td, universe, planets] = await Promise.all([
    getTranslations('sky'),
    getTranslations('discover'),
    currentUniverse(access),
    getPlanets(access),
  ])
  // O céu é de temporadas e episódios: só existe para séries.
  const series = universe?.kind === 'TV_SERIES'
  const matches = universe && series ? await getMatches(access, universe.id) : []
  const path = `/orbitas/${access.orbitId}`
  const { summary, seasons, season, ...sky } = buildSky(
    matches,
    Number((await searchParams).temporada),
  )
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <OursViews path={`${path}/nossos`} view="sky" />
      </div>
      {universe && (
        <div className="max-w-full min-w-0 justify-self-start">
          <UniversePicker
            orbitId={access.orbitId}
            path={`${path}/nossos/ceu`}
            current={universe.id}
            choices={universe.choices}
          />
        </div>
      )}
      {universe && !series ? (
        <p className="max-w-[52ch]">{t('onlySeries')}</p>
      ) : season === undefined ? (
        <div className="empty">
          <RefreshOnReturn />
          <Duo className="duo" pose="wait" />
          <p className="max-w-[52ch]">{t('empty')}</p>
          <Link className={buttonClass('primary')} href={`${path}/descobrir`}>
            {td('discover')}
          </Link>
        </div>
      ) : (
        <>
          <p>
            {t('summary', { matches: summary.matches, seen: summary.seen })}
            {summary.richest !== undefined && ` ${t('richest', { season: summary.richest })}`}
          </p>
          {seasons.length > 1 && (
            <nav className="pills" aria-label={td('season')}>
              <span aria-hidden="true">{td('season')}</span>
              {seasons.map((number) => (
                <Link
                  key={number}
                  href={`${path}/nossos/ceu?temporada=${number}`}
                  aria-current={number === season ? 'true' : undefined}
                  aria-label={t('season', { season: number })}
                  replace
                  scroll={false}
                >
                  {number}
                  <LinkPending />
                </Link>
              ))}
            </nav>
          )}
          <SkyMap key={season} path={`${path}/nossos`} season={season} planets={planets} {...sky} />
        </>
      )}
    </div>
  )
}
