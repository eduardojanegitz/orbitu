import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { getFavorites } from '@/modules/discovery/favorites'
import { getMatch } from '@/modules/discovery/matches'
import { EpisodeDetail } from '@/modules/discovery/ui/episode-detail'
import { FavoriteButton } from '@/modules/discovery/ui/favorite-button'
import { MatchesSeen } from '@/modules/discovery/ui/matches-seen'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { areRemindersOn } from '@/modules/planning/reminders'
import { PlanPanel } from '@/modules/planning/ui/plan-panel'
import { serverNow } from '@/platform/clock'
import { BackLink } from '@/ui/links'
import { buttonClass } from '@/ui/button'

export async function generateMetadata() {
  return { title: (await getTranslations('planning'))('page') }
}

export default async function MatchPage({
  params,
  searchParams,
}: PageProps<'/orbitas/[id]/nossos/[item]'>) {
  const { id, item } = await params
  const { user, access } = await requirePageOrbit(id)
  // Item sem match e item inexistente: a mesma tela.
  const match = z.uuid().safeParse(item).success ? await getMatch(access, item) : null
  if (!match) notFound()
  const t = await getTranslations('planning')
  const [orbit, favorites] = await Promise.all([getOrbit(access), getFavorites(access)])
  return (
    <div className="grid gap-8">
      <MatchesSeen orbitId={orbit.id} itemId={match.id} count={Number(match.isNew)} />
      <BackLink href={`/orbitas/${orbit.id}/nossos`}>{t('back')}</BackLink>
      <EpisodeDetail match={match} hideSpoilers={user.hideSpoilers}>
        <FavoriteButton
          orbitId={orbit.id}
          itemId={match.id}
          title={match.title}
          initial={favorites.has(match.id)}
        />
      </EpisodeDetail>
      <PlanPanel
        orbitId={orbit.id}
        other={orbit.other}
        match={{
          id: match.id,
          active: match.active,
          experience: match.experience,
          plan: match.plan,
        }}
        startOpen={(await searchParams).marcar === '1'}
        reminders={areRemindersOn()}
        past={!!match.plan && match.plan.startsAt.getTime() <= serverNow()}
      />
      <Link
        className={`${buttonClass()} justify-self-start`}
        href={`/orbitas/${orbit.id}/chat?match=${match.id}`}
      >
        {t('chat')}
      </Link>
    </div>
  )
}
