import { getTranslations } from 'next-intl/server'
import type { CurrentUniverse } from '@/modules/catalog/choice'
import { formOf } from '@/modules/catalog/present'
import { UniverseTile } from '@/modules/catalog/ui/universe-tile'
import type { OrbitAccess } from '@/modules/orbits/access'
import { getProgress } from '../progress'
import { GoLink } from '@/ui/links'
import { UniverseCover } from '@/ui/universe-cover'

type UniverseBoardProps = { access: OrbitAccess; other: string; universe: CurrentUniverse }

/** Todos os universos, por categoria. A escolha é só de quem olha (ADR 0038 e 0049). */
export async function UniverseBoard({ access, other, universe }: UniverseBoardProps) {
  const t = await getTranslations('explore')
  const td = await getTranslations('discover')
  const { choices, undecided } = universe
  const progress = await getProgress(
    access,
    choices.map(({ id }) => id),
  )
  const groups = Map.groupBy(choices, ({ category, own }) =>
    own ? td('ownUniverses') : (category ?? td('otherUniverses')),
  )
  const path = `/orbitas/${access.orbitId}`
  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p className="max-w-[60ch]">{t('body', { name: other })}</p>
      </div>
      {[...groups].map(([category, list], index) => (
        <section key={category} aria-labelledby={`category-${index}`} className="grid gap-4">
          <h2 id={`category-${index}`} className="text-(length:--text-title)">
            {category}
          </h2>
          <ul className="grid list-none gap-4 p-0 sm:grid-cols-2">
            {list.map((choice) => {
              const { total, voted } = progress.get(choice.id) ?? { total: 0, voted: 0 }
              return (
                <li key={choice.id}>
                  <UniverseTile
                    orbitId={access.orbitId}
                    universe={choice}
                    current={!undecided && choice.id === universe.id}
                    detail={t('count', { kind: formOf(choice.kind), total })}
                    progress={voted ? t('voted', { voted }) : undefined}
                  />
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <div className="border-t-3 border-line pt-6">
        <GoLink
          card
          href={`${path}/universos`}
          lead={<UniverseCover name="star" className="universe-tile-cover" />}
          title={t('create')}
        >
          {t('own')}
        </GoLink>
      </div>
    </div>
  )
}
