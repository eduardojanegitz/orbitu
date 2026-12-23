import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { requireStaffPage } from '@/modules/staff/access'
import { viewAccount } from '@/modules/staff/moderation'
import { ReasonAction } from '@/modules/staff/ui/moderation-forms'
import { Tag } from '@/ui/content'
import { LinkPending } from '@/ui/link-pending'

export async function generateMetadata() {
  return { title: (await getTranslations('staff'))('accounts.title') }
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

/** Abrir esta tela fica no registro. Nada de órbitas, votos, conversas ou preferências. */
export default async function AccountPage({ params }: PageProps<'/admin/contas/[id]'>) {
  const staff = await requireStaffPage('accounts')
  const { id } = await params
  const view = await viewAccount(staff, id)
  if (!view) notFound()
  const { account, moderator, blocks, reports } = view
  const t = await getTranslations('staff')
  const format = await getFormatter()
  const when = (date: Date) => format.dateTime(date, { dateStyle: 'short', timeStyle: 'short' })
  const api = `/admin/accounts/${account.id}`
  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <h1 className="min-w-0 wrap-anywhere text-(length:--text-heading)">{account.name}</h1>
        <p className="min-w-0 wrap-anywhere">{account.email}</p>
        <div className="flex flex-wrap gap-2">
          <Tag>
            {account.suspendedAt
              ? t('accounts.suspended', { date: when(account.suspendedAt) })
              : t('accounts.active')}
          </Tag>
          {account.hasRole && <Tag>{t('accounts.hasRole')}</Tag>}
        </div>
        <p className="text-muted">
          {t('accounts.created', { date: when(account.createdAt) })}
          <br />
          {account.lastEntry
            ? t('accounts.lastEntry', { date: when(account.lastEntry) })
            : t('accounts.noEntry')}
          <br />
          {t('accounts.sessions', { count: account.sessions })}
        </p>
      </div>
      {moderator && reports.length > 0 && (
        <Part id="reports" title={t('accounts.reports.title')}>
          <ul className="grid list-none border-y-2 border-under p-0">
            {reports.map((report) => (
              <li key={report.id} className="border-t-2 border-under first:border-t-0">
                <Link
                  href={`/admin/denuncias/${report.id}`}
                  className="block py-3 no-underline hover:underline"
                >
                  {t(`reasons.${report.reason}`)} ·{' '}
                  {report.reportedId === account.id
                    ? t('accounts.reports.received')
                    : t('accounts.reports.made')}{' '}
                  · {when(report.createdAt)}
                  <LinkPending corner />
                </Link>
              </li>
            ))}
          </ul>
        </Part>
      )}
      {account.sessions > 0 && (
        <Part id="logout" title={t('accounts.logout.title')} body={t('accounts.logout.body')}>
          <ReasonAction
            path={`${api}/sessions`}
            action={t('accounts.logout.action')}
            done={t('accounts.logout.done')}
          />
        </Part>
      )}
      {moderator &&
        (account.suspendedAt ? (
          <Part
            id="reactivate"
            title={t('accounts.reactivate.title')}
            body={t('accounts.reactivate.body')}
          >
            <ReasonAction
              path={`${api}/suspend`}
              body={{ suspended: false }}
              action={t('accounts.reactivate.action')}
              done={t('accounts.reactivate.done')}
            />
          </Part>
        ) : (
          <Part id="suspend" title={t('accounts.suspend.title')} body={t('accounts.suspend.body')}>
            <ReasonAction
              path={`${api}/suspend`}
              body={{ suspended: true }}
              action={t('accounts.suspend.action')}
              done={t('accounts.suspend.done')}
              danger
            />
          </Part>
        ))}
      {moderator && (
        <Part id="blocks" title={t('accounts.blocks.title')} body={t('accounts.blocks.body')}>
          {blocks.length ? (
            <ul className="grid list-none gap-6 p-0">
              {blocks.map((block) => (
                <li key={block.blocked.id} className="grid gap-3">
                  <p>
                    <b>{block.blocked.name}</b>{' '}
                    <span className="text-muted">
                      {t('accounts.blocks.since', { date: when(block.createdAt) })}
                    </span>
                  </p>
                  <ReasonAction
                    path={`${api}/unblock`}
                    body={{ blockedId: block.blocked.id }}
                    action={t('accounts.blocks.action', { name: block.blocked.name })}
                    done={t('accounts.blocks.done')}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p>{t('accounts.blocks.none')}</p>
          )}
        </Part>
      )}
    </div>
  )
}
