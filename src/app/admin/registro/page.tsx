import { getFormatter, getTranslations } from 'next-intl/server'
import { requireStaffPage } from '@/modules/staff/access'
import { readAudit } from '@/modules/staff/manage'
import { ROLES, type Role } from '@/modules/staff/rules'
import { Tag } from '@/ui/content'

export async function generateMetadata() {
  return { title: (await getTranslations('staff'))('audit.title') }
}

export default async function AuditPage() {
  const staff = await requireStaffPage()
  const t = await getTranslations('staff')
  const format = await getFormatter()
  const { whole, limit, entries } = await readAudit(staff)
  // O ponto separa seções nos textos: "panel.enter" vira a chave "panel_enter".
  const label = (action: string) => {
    const key = `audit.actions.${action.replace('.', '_')}` as 'audit.actions.panel_enter'
    return t.has(key) ? t(key) : action
  }
  /** O detalhe guarda nomes fixos; aqui viram texto. */
  const describe = (detail: string | null) =>
    detail
      ?.split(':')
      .map((part) =>
        ROLES.includes(part as Role)
          ? t(`roles.${part as Role}`)
          : t.has(`audit.details.${part as 'code'}`)
            ? t(`audit.details.${part as 'code'}`)
            : part,
      )
      .join(', ')
  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <h1 className="text-(length:--text-heading)">{t('audit.title')}</h1>
        <p>{t(whole ? 'audit.whole' : 'audit.own', { limit })}</p>
      </div>
      {entries.length ? (
        <ol className="grid list-none border-y-2 border-under p-0">
          {entries.map((entry) => (
            <li key={entry.id} className="grid gap-1 border-t-2 border-under py-4 first:border-t-0">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <b>{label(entry.action)}</b>
                {entry.refused && <Tag>{t('audit.refused')}</Tag>}
                <span className="text-muted">
                  {format.dateTime(entry.at, { dateStyle: 'short', timeStyle: 'medium' })}
                </span>
              </p>
              <p className="min-w-0 break-words">
                {entry.actor ?? t('audit.fromTerminal')}
                {entry.target && ` ${t('audit.on', { target: entry.target })}`}
                {entry.detail && ` (${describe(entry.detail)})`}
              </p>
              {entry.reason && (
                <p className="min-w-0 break-words text-muted">
                  {t('audit.reason', { reason: entry.reason })}
                </p>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p>{t('audit.empty')}</p>
      )}
    </div>
  )
}
