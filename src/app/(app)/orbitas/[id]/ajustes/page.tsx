import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { BlockButton, EndButton } from '@/modules/orbits/ui/orbit-actions'
import { ReportLink } from '@/modules/orbits/ui/report-link'
import { LearnIcon } from '@/ui/icons'
import { BackLink, GoLink } from '@/ui/links'

export async function generateMetadata() {
  return { title: (await getTranslations('orbits.settings'))('title') }
}

/** O que se usa pouco, e o que protege: a um toque da tela da órbita (ADR 0050). */
export default async function OrbitSettingsPage({ params }: PageProps<'/orbitas/[id]/ajustes'>) {
  const { access } = await requirePageOrbit((await params).id)
  const [t, orbit] = await Promise.all([getTranslations('orbits'), getOrbit(access)])
  const { id, other } = orbit
  const path = `/orbitas/${id}`
  // Antes do aceite só existe o convite, e ele fica na tela da órbita.
  if (!orbit.active) redirect(path)
  return (
    <div className="grid max-w-2xl gap-6">
      <BackLink href={path}>{t('label', { name: other })}</BackLink>
      <h1 className="text-(length:--text-heading)">{t('settings.title')}</h1>
      <div className="border-y-2 border-under">
        <GoLink href="/treino" lead={<LearnIcon />} title={t('settings.training')}>
          {t('settings.trainingBody')}
        </GoLink>
      </div>
      <section className="grid gap-6">
        <h2 className="text-(length:--text-title)">{t('settings.safety')}</h2>
        <div className="grid justify-items-start gap-2">
          <p>{t('settings.end')}</p>
          <EndButton id={id} name={other} />
        </div>
        <div className="grid justify-items-start gap-2">
          <p>{t('settings.block')}</p>
          <BlockButton name={other} path={`/orbits/${id}/block`} />
        </div>
        <div className="grid justify-items-start gap-2">
          <p>{t('settings.report')}</p>
          <ReportLink href={`${path}/denunciar`} name={other} />
        </div>
      </section>
    </div>
  )
}
