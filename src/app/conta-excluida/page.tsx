import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { SiteHeader } from '../site-header'

export async function generateMetadata() {
  return { title: (await getTranslations('accountDeleted'))('title') }
}

export default async function AccountDeletedPage() {
  const t = await getTranslations('accountDeleted')
  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-5 py-5">
      <SiteHeader />
      <main className="grid max-w-[65ch] justify-items-start gap-4 py-8 lg:py-14">
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p>{t('body')}</p>
        <Link className="py-3" href="/">
          {t('home')}
        </Link>
      </main>
    </div>
  )
}
