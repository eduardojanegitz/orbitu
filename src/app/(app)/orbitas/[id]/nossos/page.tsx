import Link from 'next/link'
import { LinkPending } from '@/ui/link-pending'
import { getTranslations } from 'next-intl/server'
import { currentUniverse } from '@/modules/catalog/choice'
import { UniversePicker } from '@/modules/catalog/ui/universe-picker'
import { getFavorites } from '@/modules/discovery/favorites'
import { getMatches, getNewMatches } from '@/modules/discovery/matches'
import { FavoriteButton } from '@/modules/discovery/ui/favorite-button'
import { ItemRow } from '@/modules/discovery/ui/item-row'
import { MatchesSeen } from '@/modules/discovery/ui/matches-seen'
import { RefreshOnReturn } from '@/modules/discovery/ui/refresh-on-return'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { arrange, parseView, VIEWS } from '@/modules/planning/ours'
import { OursViews } from '@/modules/planning/ui/ours-views'
import { PlanTime } from '@/modules/planning/ui/plan-time'
import { AddressFilter } from '@/ui/address-filter'
import { buttonClass } from '@/ui/button'
import { Status } from '@/ui/content'
import { Duo } from '@/ui/poke'

export async function generateMetadata() {
  return { title: (await getTranslations('discover'))('ours.title') }
}

const STATE = { PENDING: 'pending', PLANNED: 'planned', COMPLETED: 'completed' } as const

export default async function OursPage({
  params,
  searchParams,
}: PageProps<'/orbitas/[id]/nossos'>) {
  const { user, access } = await requirePageOrbit((await params).id)
  const universe = await currentUniverse(access)
  const [t, tp, ts, orbit, matches, favorites, fresh] = await Promise.all([
    getTranslations('discover'),
    getTranslations('planning'),
    getTranslations('surprise'),
    getOrbit(access),
    getMatches(access, universe?.id),
    getFavorites(access),
    getNewMatches(access),
  ])
  const path = `/orbitas/${orbit.id}`
  const view = parseView((await searchParams).ver)
  const shown = arrange(matches, favorites, view)
  const active = shown.filter((match) => match.active)
  const inactive = shown.filter((match) => !match.active)
  const rows = (list: typeof shown) => (
    <ul>
      {list.map((match) => (
        <ItemRow
          key={match.id}
          level="h3"
          item={match}
          href={`${path}/nossos/${match.id}`}
          hideSpoilers={user.hideSpoilers}
          inactive={!match.active}
        >
          <div className="mr-auto grid gap-1">
            {(match.active || match.experience === 'COMPLETED') && (
              <Status state={STATE[match.experience]} label={tp(`states.${match.experience}`)} />
            )}
            {match.plan && (
              <span className="text-(length:--text-sm)">
                <PlanTime startsAt={match.plan.startsAt} />
              </span>
            )}
            {!match.active && <p className="text-(length:--text-sm)">{t('ours.ended')}</p>}
          </div>
          <FavoriteButton
            orbitId={orbit.id}
            itemId={match.id}
            title={match.title}
            initial={favorites.has(match.id)}
          />
        </ItemRow>
      ))}
    </ul>
  )
  return (
    <div className="grid gap-4">
      <RefreshOnReturn />
      <MatchesSeen orbitId={orbit.id} count={fresh} />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="text-(length:--text-heading)">{t('ours.title')}</h1>
        {matches.length > 0 && <OursViews path={`${path}/nossos`} view="list" />}
      </div>
      {universe && (
        <div className="max-w-full min-w-0 justify-self-start">
          <UniversePicker
            orbitId={orbit.id}
            path={`${path}/nossos`}
            current={universe.id}
            choices={universe.choices}
          />
        </div>
      )}
      {matches.length > 0 && (
        <>
          <p>{t('ours.body')}</p>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <AddressFilter
              label={tp('filter.label')}
              path={`${path}/nossos`}
              param="ver"
              value={view ?? ''}
              options={[
                { value: '', label: tp('filter.all') },
                ...VIEWS.map((value) => ({ value, label: tp(`filter.${value}`) })),
              ]}
            />
            {matches.some((match) => match.active) && (
              <Link className={buttonClass()} href={`${path}/nossos/surpresa`}>
                {ts('title')}
                <LinkPending corner />
              </Link>
            )}
          </div>
        </>
      )}
      {view === 'favoritos' && <p>{tp('filter.favoritesOnly')}</p>}
      {active.length > 0 && (
        <section aria-label={t('ours.active')}>
          <h2 className="sr-only">{t('ours.active')}</h2>
          {rows(active)}
        </section>
      )}
      {view && !shown.length && <p>{tp('filter.empty')}</p>}
      {!view && !active.length && (
        <div className="empty">
          <Duo className="duo" />
          <p className="max-w-[52ch]">{t(orbit.active ? 'ours.empty' : 'ours.pending')}</p>
        </div>
      )}
      {!view && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            className={buttonClass(active.length ? 'default' : 'primary')}
            href={`${path}/descobrir`}
          >
            {t('discover')}
          </Link>
          {!orbit.active && (
            <Link className={buttonClass()} href={path}>
              {t('seeInvite')}
            </Link>
          )}
        </div>
      )}
      {inactive.length > 0 && (
        <section className="mt-6 grid gap-4">
          <h2 className="text-(length:--text-title)">{t('ours.inactive')}</h2>
          {rows(inactive)}
        </section>
      )}
    </div>
  )
}
