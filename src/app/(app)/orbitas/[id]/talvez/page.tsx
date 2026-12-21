import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { currentUniverse } from '@/modules/catalog/choice'
import { UniversePicker } from '@/modules/catalog/ui/universe-picker'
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
  const [orbit, universe] = await Promise.all([getOrbit(access), currentUniverse(access)])
  const votes = universe ? await getOwnVotes(access, universe.id, { value: 'MAYBE' }) : []
  const path = `/orbitas/${orbit.id}/descobrir`
  return (
    <div className="grid gap-4">
      <Link className="justify-self-start py-1" href={path}>
        {t('back')}
      </Link>
      <h1 className="text-(length:--text-heading)">{t('maybe.title')}</h1>
      <p>{t('maybe.body')}</p>
      {universe && (
        <div className="max-w-full min-w-0 justify-self-start">
          <UniversePicker
            orbitId={orbit.id}
            path={`/orbitas/${orbit.id}/talvez`}
            current={universe.id}
            choices={universe.choices}
          />
        </div>
      )}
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
