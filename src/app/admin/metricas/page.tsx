import { getFormatter, getTranslations } from 'next-intl/server'
import { requireStaffPage } from '@/modules/staff/access'
import { getMetrics } from '@/modules/staff/metrics'

export async function generateMetadata() {
  return { title: (await getTranslations('staff'))('metrics.title') }
}

export default async function MetricsPage() {
  await requireStaffPage('metrics')
  const [t, tAchievements, format, metrics] = await Promise.all([
    getTranslations('staff.metrics'),
    getTranslations('planet.achievements'),
    getFormatter(),
    getMetrics(),
  ])
  // A semana vem como data, sem hora: formatar em UTC evita voltar um dia.
  const week = (date: string) =>
    format.dateTime(new Date(date), { day: 'numeric', month: 'numeric', timeZone: 'UTC' })
  const small = (
    <>
      <span aria-hidden="true">{t('smallShort')}</span>
      <span className="sr-only">{t('small')}</span>
    </>
  )
  const count = (value: number | null) => (value === null ? small : format.number(value))
  return (
    <div className="grid gap-10">
      <div className="grid gap-3">
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p>{t('body')}</p>
      </div>

      <section aria-labelledby="now" className="grid gap-3">
        <h2 id="now" className="text-(length:--text-title)">
          {t('now')}
        </h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          {(['accounts', 'orbits'] as const).map((key) => (
            <div key={key} className="metric-figure">
              <dt>{t(key)}</dt>
              <dd className="m-0 text-(length:--text-title) font-bold">
                {metrics[key] === null ? t('small') : t('about', { count: metrics[key] })}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-muted">{t('nowHint')}</p>
      </section>

      <section aria-labelledby="weekly" className="grid min-w-0 gap-3">
        <h2 id="weekly" className="text-(length:--text-title)">
          {t('weekly')}
        </h2>
        <p className="text-muted">{t('smallHint')}</p>
        <div className="metric-scroll" role="region" aria-labelledby="weekly-caption" tabIndex={0}>
          <table className="metric-table">
            <caption id="weekly-caption" className="sr-only">
              {t('weeklyLabel')}
            </caption>
            <thead>
              <tr>
                <th scope="col">{t('metric')}</th>
                {metrics.weeks.map((date) => (
                  <th key={date} scope="col">
                    <span aria-hidden="true">{week(date)}</span>
                    <span className="sr-only">{t('weekOf', { date: week(date) })}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {metrics.rows.map(({ metric, values }) => (
                <tr key={metric}>
                  <th scope="row">{t(`names.${metric}`)}</th>
                  {values.map((value, index) => (
                    <td key={metrics.weeks[index]}>{count(value)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="achievements" className="grid gap-3">
        <h2 id="achievements" className="text-(length:--text-title)">
          {t('achievements')}
        </h2>
        <p>{t('achievementsBody')}</p>
        <ul className="grid list-none border-y-2 border-under p-0">
          {metrics.achievements.map(({ key, holders }) => (
            <li
              key={key}
              className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t-2 border-under py-4 first:border-t-0"
            >
              <span className="min-w-0">
                <b>{tAchievements(`${key}.name`)}</b>
                <br />
                <span className="text-muted">{tAchievements(`${key}.how`)}</span>
              </span>
              <span>
                <span className="sr-only">{t('holders')}: </span>
                {count(holders)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
