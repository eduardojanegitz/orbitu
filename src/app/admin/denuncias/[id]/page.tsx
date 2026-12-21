import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { getReport } from '@/modules/orbits/moderation'
import { requireStaffPage } from '@/modules/staff/access'
import { ExcerptReader, ReasonAction, ResolveForm } from '@/modules/staff/ui/moderation-forms'
import { LinkPending } from '@/ui/link-pending'

export async function generateMetadata() {
  return { title: (await getTranslations('staff'))('report.title') }
}

function Part({
  id,
  title,
  body,
  children,
}: {
  id: string
  title: string
  body?: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="grid gap-4 border-t-3 border-line pt-6">
      <h2 id={id} className="text-(length:--text-title)">
        {title}
      </h2>
      {body && <p>{body}</p>}
      {children}
    </section>
  )
}

/** Mostra a denúncia sem os trechos: eles só chegam pelo pedido com motivo (ADR 0037). */
export default async function ReportPage({ params }: PageProps<'/admin/denuncias/[id]'>) {
  await requireStaffPage('moderate')
  const { id } = await params
  const report = await getReport(id).catch(() => null)
  if (!report) notFound()
  const t = await getTranslations('staff')
  const format = await getFormatter()
  const when = (date: Date) => format.dateTime(date, { dateStyle: 'short', timeStyle: 'short' })
  const api = `/admin/reports/${report.id}`
  const person = (who: { id: string; name: string; email: string } | null, fallback: string) =>
    who ? (
      <>
        <b>{who.name}</b> <span className="text-muted">{who.email}</span>{' '}
        <Link href={`/admin/contas/${who.id}`}>
          {t('report.openAccount')}
          <LinkPending corner />
        </Link>
      </>
    ) : (
      fallback
    )
  const orbit = !report.orbit
    ? t('reports.orbitGone')
    : report.orbit.status === 'ACTIVE'
      ? t('reports.orbitActive')
      : t('reports.orbitEnded')
  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <h1 className="text-(length:--text-heading)">{t(`reasons.${report.reason}`)}</h1>
        <p className="text-muted">
          {when(report.createdAt)} · {orbit}
        </p>
        {report.resolvedAt && report.resolution && (
          <p>
            {t('report.resolvedAt', {
              date: when(report.resolvedAt),
              resolution: t(`resolutions.${report.resolution}`),
            })}
          </p>
        )}
      </div>
      <dl className="grid gap-4">
        <div>
          <dt className="font-bold">{t('report.reported')}</dt>
          <dd className="m-0 min-w-0 wrap-anywhere">
            {person(
              report.reported,
              t('reports.deletedReported', {
                name: `${report.reportedName} <${report.reportedEmail}>`,
              }),
            )}
          </dd>
        </div>
        <div>
          <dt className="font-bold">{t('report.reporter')}</dt>
          <dd className="m-0 min-w-0 wrap-anywhere">
            {person(report.reporter, t('reports.deleted'))}
          </dd>
        </div>
        <div>
          <dt className="font-bold">{t('report.details')}</dt>
          <dd className="m-0 min-w-0 wrap-anywhere whitespace-pre-wrap">
            {report.details ?? t('report.noDetails')}
          </dd>
        </div>
      </dl>
      <Part id="excerpts" title={t('report.excerpts.title')} body={t('report.excerpts.body')}>
        {report._count.excerpts ? (
          <ExcerptReader path={`${api}/excerpts`} />
        ) : (
          <p>{t('report.excerpts.none')}</p>
        )}
      </Part>
      {report.orbit?.status === 'ACTIVE' && (
        <Part id="end-orbit" title={t('report.endOrbit.title')} body={t('report.endOrbit.body')}>
          <ReasonAction
            path={`${api}/end-orbit`}
            action={t('report.endOrbit.action')}
            done={t('report.endOrbit.done')}
            danger
          />
        </Part>
      )}
      {!report.resolvedAt && (
        <Part id="resolve" title={t('report.resolve.title')} body={t('report.resolve.body')}>
          <ResolveForm path={`${api}/resolve`} />
        </Part>
      )}
    </div>
  )
}
