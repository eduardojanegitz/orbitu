import Link from 'next/link'
import { getFormatter, getTranslations } from 'next-intl/server'
import { listCatalog, listCategories } from '@/modules/catalog/admin'
import { requireStaffPage } from '@/modules/staff/access'
import { PICKS_KINDS } from '@/modules/staff/rules'
import { ActionButton, CatalogSearch, CategoryName } from '@/modules/staff/ui/catalog-forms'
import { Tag } from '@/ui/content'
import { LinkPending } from '@/ui/link-pending'

export async function generateMetadata() {
  return { title: (await getTranslations('staff'))('catalog.title') }
}

export default async function CatalogPage() {
  await requireStaffPage('catalog')
  const t = await getTranslations('staff.catalog')
  const format = await getFormatter()
  const [universes, categories] = await Promise.all([listCatalog(), listCategories()])
  const missing = PICKS_KINDS.filter(
    (kind) => !universes.some((universe) => universe.kind === kind),
  )
  return (
    <div className="grid gap-10">
      <div className="grid gap-3">
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p>{t('body')}</p>
      </div>
      <section aria-labelledby="universes" className="grid gap-3">
        <h2 id="universes" className="text-(length:--text-title)">
          {t('universes')}
        </h2>
        {universes.length ? (
          <ul className="grid list-none border-y-2 border-under p-0">
            {universes.map((universe) => (
              <li key={universe.id} className="border-t-2 border-under first:border-t-0">
                <Link
                  href={`/admin/catalogo/${universe.id}`}
                  className="grid gap-1 py-4 no-underline hover:underline"
                >
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <b className="min-w-0 wrap-anywhere">{universe.name}</b>
                    <Tag>{t(universe.publishedAt ? 'published' : 'hidden')}</Tag>
                  </span>
                  <span className="text-muted">
                    {[
                      t(`kinds.${universe.kind}`),
                      universe.category ?? t('noCategory'),
                      t('items', { count: universe.items }),
                      universe.syncedAt
                        ? t('syncedAt', {
                            date: format.dateTime(universe.syncedAt, { dateStyle: 'short' }),
                          })
                        : t('neverSynced'),
                    ].join(' · ')}
                  </span>
                  {universe.lastSync?.status === 'FAILED' && <span>{t('lastFailed')}</span>}
                  <LinkPending corner />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>{t('empty')}</p>
        )}
      </section>
      <section aria-labelledby="add" className="grid gap-4 border-t-3 border-line pt-6">
        <h2 id="add" className="text-(length:--text-title)">
          {t('addTitle')}
        </h2>
        <CatalogSearch />
        {missing.length > 0 && (
          <div className="grid gap-3">
            <h3>{t('picksTitle')}</h3>
            <p className="max-w-[60ch]">{t('picksBody')}</p>
            <div className="flex flex-wrap gap-3">
              {missing.map((kind) => (
                <ActionButton
                  key={kind}
                  path="/admin/catalog/add"
                  body={{ kind }}
                  label={t(`addPicks.${kind}`)}
                  done={t('picksAdded')}
                />
              ))}
            </div>
          </div>
        )}
      </section>
      <section aria-labelledby="categories" className="grid gap-4 border-t-3 border-line pt-6">
        <h2 id="categories" className="text-(length:--text-title)">
          {t('categories')}
        </h2>
        <p>{t('categoriesBody')}</p>
        <ol className="grid list-none gap-6 p-0">
          {categories.map((category, index) => (
            <li key={category.id} className="grid gap-3">
              <p>
                <b>{category.name}</b>{' '}
                <span className="text-muted">
                  {t('universeCount', { count: category._count.universes })}
                </span>
              </p>
              <CategoryName id={category.id} name={category.name} />
              <div className="flex flex-wrap gap-3">
                {index > 0 && (
                  <ActionButton
                    path={`/admin/categories/${category.id}/move`}
                    body={{ direction: 'up' }}
                    label={t('up', { name: category.name })}
                    done={t('moved')}
                    variant="quiet"
                  />
                )}
                {index < categories.length - 1 && (
                  <ActionButton
                    path={`/admin/categories/${category.id}/move`}
                    body={{ direction: 'down' }}
                    label={t('down', { name: category.name })}
                    done={t('moved')}
                    variant="quiet"
                  />
                )}
              </div>
            </li>
          ))}
        </ol>
        <CategoryName />
      </section>
    </div>
  )
}
