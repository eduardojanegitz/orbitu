import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { getOwnVotes } from '@/modules/discovery/own-votes'
import { MaybeList } from '@/modules/discovery/ui/maybe-list'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'

export async function generateMetadata() {
  return { title: (await getTranslations('discover'))('maybe.title') }
}

export default async function MaybePage({ params }: PageProps<'/orbitas/[id]/talvez'>) {
  const { user, access } = await requirePageOrbit((await params).id)
  const t = await getTranslations('discover')
  const [orbit, votes] = await Promise.all([
    getOrbit(access),
    getOwnVotes(access, 'friends', { value: 'MAYBE' }),
  ])
  const path = `/orbitas/${orbit.id}/descobrir`
  return (
    <div className="grid gap-4">
      <Link className="justify-self-start py-1" href={path}>
        {t('back')}
      </Link>
      <h1 className="text-(length:--text-heading)">{t('maybe.title')}</h1>
      <p>{t('maybe.body')}</p>
      <MaybeList
        path={path}
        orbitId={orbit.id}
        other={orbit.other}
        active={orbit.active}
        hideSpoilers={user.hideSpoilers}
        votes={votes}
      />
    </div>
  )
}
