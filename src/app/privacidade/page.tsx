import { getTranslations } from 'next-intl/server'
import { SiteHeader } from '@/app/site-header'

const SECTIONS = [
  'sees',
  'hidden',
  'limits',
  'data',
  'orbits',
  'services',
  'rules',
  'rights',
  'retention',
  'images',
] as const

export async function generateMetadata() {
  return { title: (await getTranslations('privacy'))('title') }
}

export default async function PrivacyPage() {
  const t = await getTranslations('privacy')
  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-5 py-5">
      <SiteHeader />
      <main className="grid max-w-[65ch] gap-8 py-8 lg:py-14">
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p className="notice bg-halo">
          <b>{t('draftTitle')}</b>
          <br />
          {t('draft')}
        </p>
        {SECTIONS.map((key) => (
          <section key={key}>
            <h2 className="text-(length:--text-title)">{t(`sections.${key}.title`)}</h2>
            <p className="mt-2">{t(`sections.${key}.body`)}</p>
          </section>
        ))}
      </main>
    </div>
  )
}
