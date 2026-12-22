import { getFormatter, getTranslations } from 'next-intl/server'
import { requireStaffPage } from '@/modules/staff/access'
import { getHealth } from '@/modules/staff/health'
import { OLD_VERSION, OTHER } from '@/platform/screens'

export async function generateMetadata() {
  return { title: (await getTranslations('staff'))('health.title') }
}

export default async function HealthPage() {
  await requireStaffPage('metrics')
  const [t, tMetrics, format, health] = await Promise.all([
    getTranslations('staff.health'),
    getTranslations('staff.metrics'),
    getFormatter(),
    getHealth(),
  ])
  const day = (date: string) =>
    format.dateTime(new Date(date), {
      dateStyle: 'short',
      timeZone: date.length === 10 ? 'UTC' : 'America/Sao_Paulo',
    })
  return (
    <div className="grid gap-10">
      <div className="grid gap-3">
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p>{t('body')}</p>
      </div>

      <section aria-labelledby="services" className="grid gap-3">
        <h2 id="services" className="text-(length:--text-title)">
          {t('services')}
        </h2>
        <ul className="grid list-none gap-3 p-0 sm:grid-cols-2">
          {health.services.map((service) => (
            <li key={service.key} className="health-card" data-state={service.state}>
              <span className="flex flex-wrap items-center justify-between gap-2">
                <b className="min-w-0">{t(`names.${service.key}`)}</b>
                <span className="health-state">{t(`states.${service.state}`)}</span>
              </span>
              <span className="text-muted">
                {t(
                  `notes.${service.key === 'reminders' && service.state !== 'off' ? 'remindersOn' : service.key}`,
                )}
              </span>
              {service.key === 'tmdb' && (
                <span>
                  {service.lastAt ? t('lastSync', { date: day(service.lastAt) }) : t('neverSynced')}
                </span>
              )}
              {['live', 'push', 'email'].includes(service.key) && (
                <span>
                  {t('sent', {
                    count: service.sent === null ? tMetrics('small') : format.number(service.sent),
                  })}
                </span>
              )}
              {service.failed !== null && (
                <span>
                  {t(service.key === 'limits' ? 'refused' : 'failed', {
                    count: format.number(service.failed),
                  })}
                </span>
              )}
              {service.late !== null && (
                <span>{t('late', { count: format.number(service.late) })}</span>
              )}
              {(service.key !== 'reminders' || service.state !== 'off') && (
                <span className="text-muted">
                  {service.lastFailure
                    ? service.lastFailure.code
                      ? t('lastFailureCode', {
                          date: day(service.lastFailure.at),
                          code: service.lastFailure.code,
                        })
                      : t(service.key === 'limits' ? 'lastRefusal' : 'lastFailure', {
                          date: day(service.lastFailure.at),
                        })
                    : t('noFailure')}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="backup" className="grid gap-3">
        <h2 id="backup" className="text-(length:--text-title)">
          {t('backup.title')}
        </h2>
        <div className="health-card" data-state={health.backup.state}>
          <span className="flex flex-wrap items-center justify-between gap-2">
            <b className="min-w-0">{t('backup.name')}</b>
            <span className="health-state">{t(`states.${health.backup.state}`)}</span>
          </span>
          <span className="text-muted">{t(`backup.${health.backup.state}`)}</span>
          {health.backup.createdAt && (
            <span>{t('backup.created', { date: day(health.backup.createdAt) })}</span>
          )}
          {health.backup.createdAt && (
            <span>
              {health.backup.verifiedAt
                ? t('backup.verified', { date: day(health.backup.verifiedAt) })
                : t('backup.neverVerified')}
            </span>
          )}
        </div>
      </section>

      <section aria-labelledby="screens" className="grid gap-3">
        <h2 id="screens" className="text-(length:--text-title)">
          {t('screens.title')}
        </h2>
        <p>{t('screens.body')}</p>
        {health.screens.length === 0 ? (
          <p className="text-muted">{t('screens.none')}</p>
        ) : (
          <ul className="grid list-none gap-3 p-0">
            {health.screens.map((each) => (
              <li
                key={`${each.screen} ${each.kind} ${each.version}`}
                className="health-card"
                data-state="alert"
              >
                <b className="min-w-0 break-words">
                  {each.screen === OTHER ? t('screens.other') : each.screen}
                </b>
                <span>{t('screens.count', { kind: each.kind, count: each.count })}</span>
                <span className="text-muted">
                  {t('screens.last', {
                    date: day(each.day),
                    version: each.version === OLD_VERSION ? t('screens.old') : each.version,
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="usage" className="grid gap-3">
        <h2 id="usage" className="text-(length:--text-title)">
          {t('usage')}
        </h2>
        <p>{t('usageBody')}</p>
        <ul className="grid list-none gap-5 p-0">
          {health.meters.map((meter) => (
            <li key={meter.key} className="grid gap-2" data-alert={meter.alert || undefined}>
              <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                <b className="min-w-0">{t(`meters.${meter.key}`)}</b>
                <span>
                  {t('percent', { percent: String(meter.percent) })}
                  {meter.alert && <span className="health-state ms-2">{t('states.alert')}</span>}
                </span>
              </span>
              <span className="usage-bar" aria-hidden="true">
                <span style={{ inlineSize: `${Math.max(meter.percent, 2)}%` }} />
              </span>
              <span className="text-muted">
                {t(`meterNotes.${meter.key}`, { megabytes: String(meter.megabytes ?? '') })}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="elsewhere" className="grid gap-3">
        <h2 id="elsewhere" className="text-(length:--text-title)">
          {t('elsewhere')}
        </h2>
        <p>{t('elsewhereBody')}</p>
      </section>
    </div>
  )
}
