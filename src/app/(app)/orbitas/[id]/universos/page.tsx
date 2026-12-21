import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { ORBIT_UNIVERSES_MAX } from '@/modules/catalog/orbit-rules'
import { listOrbitUniverses } from '@/modules/catalog/orbit-universes'
import { UniverseForm } from '@/modules/catalog/ui/orbit-universe-forms'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { LinkPending } from '@/ui/link-pending'
import { UniverseCover } from '@/ui/universe-cover'

export async function generateMetadata() {
  return { title: (await getTranslations('universes'))('title') }
}

/** Os universos que a dupla criou. Só esta órbita os vê (ADR 0039). */
export default async function UniversesPage({ params }: PageProps<'/orbitas/[id]/universos'>) {
  const { access } = await requirePageOrbit((await params).id)
  const t = await getTranslations('universes')
  const [orbit, universes] = await Promise.all([getOrbit(access), listOrbitUniverses(access)])
  const path = `/orbitas/${orbit.id}`
  return (
    <div className="grid gap-8">
      <div className="grid gap-4">
        <Link className="justify-self-start py-1" href={`${path}/descobrir`}>
          {t('back')}
          <LinkPending />
        </Link>
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p className="max-w-[60ch]">{t('body', { name: orbit.other })}</p>
      </div>
      {universes.length > 0 ? (
        <ul className="grid list-none gap-4 p-0 sm:grid-cols-2">
          {universes.map((universe) => (
            <li key={universe.id}>
              <Link className="universe-tile" href={`${path}/universos/${universe.id}`}>
                <UniverseCover name={universe.cover} className="universe-tile-cover" />
                <span className="grid min-w-0 gap-1">
                  <span className="font-bold break-words">{universe.name}</span>
                  <span className="text-(length:--text-sm)">
                    {t('count', { count: universe.items })}
                  </span>
                  <span className="text-(length:--text-sm)">
                    {universe.mine ? t('byMe') : t('byOther', { name: orbit.other })}
                  </span>
                </span>
                <LinkPending corner />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="notice">{t('empty')}</p>
      )}
      <section className="grid gap-4 border-t-3 border-line pt-6">
        <h2 className="text-(length:--text-title)">{t('new')}</h2>
        {universes.length < ORBIT_UNIVERSES_MAX ? (
          <UniverseForm orbitId={orbit.id} />
        ) : (
          <p>{t('full', { max: ORBIT_UNIVERSES_MAX })}</p>
        )}
      </section>
    </div>
  )
}
