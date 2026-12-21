import Link from 'next/link'
import { LinkPending } from '@/ui/link-pending'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { LIST_ITEMS_MAX } from '@/modules/catalog/orbit-rules'
import { getOrbitUniverse } from '@/modules/catalog/orbit-universes'
import {
  EditUniverse,
  ItemForm,
  ItemRow,
  RemoveUniverse,
} from '@/modules/catalog/ui/orbit-universe-forms'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { HttpError } from '@/platform/http'
import { UniverseCover } from '@/ui/universe-cover'

export async function generateMetadata() {
  return { title: (await getTranslations('universes'))('one') }
}

/** Um universo da órbita, com os itens na ordem da dupla. Nada aqui fala de votos. */
export default async function UniversePage({
  params,
}: PageProps<'/orbitas/[id]/universos/[universeId]'>) {
  const { id, universeId } = await params
  const { access } = await requirePageOrbit(id)
  const t = await getTranslations('universes')
  const [orbit, universe] = await Promise.all([
    getOrbit(access),
    getOrbitUniverse(access, universeId).catch((error) => {
      if (error instanceof HttpError && error.status === 404) notFound()
      throw error
    }),
  ])
  const path = `/orbitas/${orbit.id}/universos`
  const others = universe.items.filter(({ mine }) => !mine).length
  return (
    <div className="grid gap-8">
      <div className="grid gap-4">
        <Link className="justify-self-start py-1" href={path}>
          {t('all')}
          <LinkPending />
        </Link>
        <div className="flex flex-wrap items-center gap-5">
          <UniverseCover name={universe.cover} className="universe-tile-cover" />
          <div className="grid min-w-0 flex-1 basis-[12em] gap-1">
            <h1 className="text-(length:--text-heading) break-words">{universe.name}</h1>
            <p className="text-(length:--text-sm)">
              {universe.mine ? t('byMe') : t('byOther', { name: orbit.other })}
            </p>
          </div>
        </div>
        {universe.description && (
          <p className="max-w-[60ch] break-words whitespace-pre-wrap">{universe.description}</p>
        )}
        {universe.mine ? (
          <div className="justify-self-start">
            <EditUniverse orbitId={orbit.id} universe={universe} />
          </div>
        ) : (
          <Link
            className="justify-self-start py-3"
            href={`/orbitas/${orbit.id}/denunciar?trecho=${universe.id}`}
          >
            {t('report')}
          </Link>
        )}
      </div>
      <section className="grid gap-4">
        <h2 className="text-(length:--text-title)">
          {t('items.heading', { count: universe.items.length })}
        </h2>
        {universe.items.length > 0 ? (
          <ol className="grid list-none gap-3 p-0">
            {universe.items.map((item, index) => (
              <ItemRow
                key={item.id}
                orbitId={orbit.id}
                universeId={universe.id}
                item={item}
                first={index === 0}
                last={index === universe.items.length - 1}
                other={orbit.other}
              />
            ))}
          </ol>
        ) : (
          <p className="notice">{t('items.empty')}</p>
        )}
      </section>
      <section className="grid gap-4 border-t-3 border-line pt-6">
        <h2 className="text-(length:--text-title)">{t('items.new')}</h2>
        {universe.items.length < LIST_ITEMS_MAX ? (
          <ItemForm orbitId={orbit.id} universeId={universe.id} />
        ) : (
          <p>{t('items.full', { max: LIST_ITEMS_MAX })}</p>
        )}
      </section>
      {universe.mine && (
        <section className="grid justify-items-start gap-4 border-t-3 border-line pt-6">
          <h2 className="text-(length:--text-title)">{t('manage')}</h2>
          <RemoveUniverse
            orbitId={orbit.id}
            universeId={universe.id}
            name={universe.name}
            others={others}
          />
        </section>
      )}
    </div>
  )
}
