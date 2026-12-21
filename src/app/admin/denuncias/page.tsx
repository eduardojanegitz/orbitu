import Link from 'next/link'
import { getFormatter, getTranslations } from 'next-intl/server'
import { listReports } from '@/modules/orbits/moderation'
import { requireStaffPage } from '@/modules/staff/access'
import { Tag } from '@/ui/content'
import { LinkPending } from '@/ui/link-pending'

export async function generateMetadata() {
  return { title: (await getTranslations('staff'))('reports.title') }
}

type Report = Awaited<ReturnType<typeof listReports>>['open'][number]

export default async function ReportsPage() {
  await requireStaffPage('moderate')
  const t = await getTranslations('staff')
  const format = await getFormatter()
  const { open, resolved } = await listReports()
  const reported = (report: Report) =>
    report.reported?.name ??
    t('reports.deletedReported', { name: report.reportedName ?? t('reports.deleted') })
  const list = (reports: Report[], empty: string) =>
    reports.length ? (
      <ol className="grid list-none border-y-2 border-under p-0">
        {reports.map((report) => (
          <li key={report.id} className="border-t-2 border-under first:border-t-0">
            <Link
              href={`/admin/denuncias/${report.id}`}
              className="grid gap-1 py-4 no-underline hover:underline"
            >
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <b>{t(`reasons.${report.reason}`)}</b>
                {report.resolution && <Tag>{t(`resolutions.${report.resolution}`)}</Tag>}
                <span className="text-muted">
                  {format.dateTime(report.createdAt, { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </span>
              <span className="min-w-0 wrap-anywhere">
                {t('reports.from', { name: report.reporter?.name ?? t('reports.deleted') })}{' '}
                {t('reports.about', { name: reported(report) })}
              </span>
              <span className="text-muted">
                {t('reports.excerptCount', { count: report._count.excerpts })}
              </span>
              <LinkPending corner />
            </Link>
          </li>
        ))}
      </ol>
    ) : (
      <p>{empty}</p>
    )
  return (
    <div className="grid gap-10">
      <div className="grid gap-3">
        <h1 className="text-(length:--text-heading)">{t('reports.title')}</h1>
        <p>{t('reports.body')}</p>
      </div>
      <section aria-labelledby="open" className="grid gap-3">
        <h2 id="open" className="text-(length:--text-title)">
          {t('reports.open')}
        </h2>
        {list(open, t('reports.noneOpen'))}
      </section>
      <section aria-labelledby="resolved" className="grid gap-3">
        <h2 id="resolved" className="text-(length:--text-title)">
          {t('reports.resolved')}
        </h2>
        {list(resolved, t('reports.noneResolved'))}
      </section>
    </div>
  )
}
