import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations } from 'next-intl/server'
import { getCatalogUniverse, listCategories } from '@/modules/catalog/admin'
import { isPicks } from '@/modules/catalog/picks'
import { isReady } from '@/modules/catalog/ready'
import { requireStaffPage } from '@/modules/staff/access'
import { ActionButton, CategoryPicker } from '@/modules/staff/ui/catalog-forms'
import { Tag } from '@/ui/content'

export async function generateMetadata() {
  return { title: (await getTranslations('staff'))('catalog.title') }
}

export default async function CatalogUniversePage({ params }: PageProps<'/admin/catalogo/[id]'>) {
  await requireStaffPage('catalog')
  const [universe, categories] = await Promise.all([
    getCatalogUniverse((await params).id),
    listCategories(),
  ])
  if (!universe) notFound()
  const t = await getTranslations('staff.catalog')
  const format = await getFormatter()
  const when = (date: Date) => format.dateTime(date, { dateStyle: 'short', timeStyle: 'short' })
  const api = `/admin/catalog/${universe.id}`
  const ready = !!universe.syncedAt && universe.items > 0 && !!universe.categoryId
  return (
    <div className="grid gap-8">
      <Link className="justify-self-start py-1" href="/admin/catalogo">
        {t('title')}
      </Link>
      <div className="grid gap-3">
        <h1 className="min-w-0 wrap-anywhere text-(length:--text-heading)">{universe.name}</h1>
        <div className="flex flex-wrap gap-2">
          <Tag>{t(universe.publishedAt ? 'published' : 'hidden')}</Tag>
          <Tag>{t(`kinds.${universe.kind}`)}</Tag>
        </div>
        <p className="text-muted">
          {[
            isReady(universe.kind)
              ? 'Orbitu'
              : isPicks(universe.kind)
                ? 'TMDB'
                : t('universe.tmdb', { id: universe.externalId }),
            t('items', { count: universe.items }),
            universe.syncedAt ? t('syncedAt', { date: when(universe.syncedAt) }) : t('neverSynced'),
          ].join(' · ')}
        </p>
      </div>
      <section className="grid gap-4 border-t-3 border-line pt-6">
        {universe.publishedAt ? (
          <>
            <p>{t('universe.hideBody')}</p>
            <div className="justify-self-start">
              <ActionButton
                path={`${api}/publish`}
                body={{ published: false }}
                label={t('universe.hide')}
                done={t('universe.hiddenDone')}
              />
            </div>
          </>
        ) : (
          <>
            {!ready && <p>{t('universe.notReady')}</p>}
            <div className="justify-self-start">
              <ActionButton
                path={`${api}/publish`}
                body={{ published: true }}
                label={t('universe.publish')}
                done={t('universe.published')}
                variant="primary"
              />
            </div>
          </>
        )}
        <div className="justify-self-start">
          <ActionButton
            path={`${api}/sync`}
            label={t('universe.sync')}
            done={t('universe.synced')}
          />
        </div>
      </section>
      <section className="grid gap-4 border-t-3 border-line pt-6">
        <CategoryPicker
          universeId={universe.id}
          current={universe.categoryId}
          categories={categories}
        />
      </section>
      <section aria-labelledby="history" className="grid gap-3 border-t-3 border-line pt-6">
        <h2 id="history" className="text-(length:--text-title)">
          {t('universe.history')}
        </h2>
        {universe.syncs.length ? (
          <ol className="grid list-none gap-2 p-0">
            {universe.syncs.map((run) => (
              <li key={run.id}>
                {run.status === 'FAILED'
                  ? t('universe.failedRun', {
                      date: when(run.startedAt),
                      error: [run.errorKind, run.errorCode].filter(Boolean).join(' '),
                    })
                  : t('universe.run', {
                      status: t(`universe.status.${run.status}`),
                      date: when(run.startedAt),
                      created: run.created,
                      updated: run.updated,
                      unchanged: run.unchanged,
                    })}
              </li>
            ))}
          </ol>
        ) : (
          <p>{t('universe.noHistory')}</p>
        )}
      </section>
    </div>
  )
}
