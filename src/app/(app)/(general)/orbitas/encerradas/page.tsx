import Link from 'next/link'
import { getFormatter, getTranslations } from 'next-intl/server'
import { requirePageUser } from '@/modules/identity/current-user'
import { listEnded } from '@/modules/orbits/safety'
import { BackToOrbits } from '@/modules/orbits/ui/back-to-orbits'
import { BlockButton } from '@/modules/orbits/ui/orbit-actions'

export async function generateMetadata() {
  return { title: (await getTranslations('orbits.ended'))('title') }
}

/** Só segurança: matches, planos e conversa não voltam a aparecer aqui. */
export default async function EndedPage() {
  const user = await requirePageUser()
  const t = await getTranslations('orbits')
  const format = await getFormatter()
  const ended = await listEnded(user.id)
  return (
    <div className="grid gap-6">
      <BackToOrbits />
      <h1 className="text-(length:--text-heading)">{t('ended.title')}</h1>
      <p className="max-w-[60ch]">{t(ended.length ? 'ended.body' : 'ended.none')}</p>
      {ended.map(({ id, name, endedAt, blocked }) => (
        <section key={id} className="grid justify-items-start gap-3 border-t-3 border-line pt-6">
          <h2 className="text-(length:--text-title)">{t('label', { name })}</h2>
          <p>{t('ended.on', { date: format.dateTime(endedAt, { dateStyle: 'long' }) })}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link className="py-3" href={`/orbitas/encerradas/${id}`}>
              {t('report.open', { name })}
            </Link>
            {blocked ? (
              <p>{t('ended.blocked')}</p>
            ) : (
              <BlockButton name={name} path={`/ended/${id}/block`} />
            )}
          </div>
        </section>
      ))}
    </div>
  )
}
