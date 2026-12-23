import { getTranslations } from 'next-intl/server'
import { currentUniverse } from '@/modules/catalog/choice'
import { UniverseBoard } from '@/modules/discovery/ui/universe-board'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'

export async function generateMetadata() {
  return { title: (await getTranslations('explore'))('title') }
}

/** O que vamos descobrir? (ADR 0049) */
export default async function ExplorePage({ params }: PageProps<'/orbitas/[id]/explorar'>) {
  const { access } = await requirePageOrbit((await params).id)
  const [orbit, universe] = await Promise.all([getOrbit(access), currentUniverse(access)])
  if (!universe) return <p>{(await getTranslations('discover'))('noCatalog')}</p>
  return <UniverseBoard access={access} other={orbit.other} universe={universe} />
}
