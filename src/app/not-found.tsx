import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { buttonClass } from '@/ui/button'
import { Mascot } from '@/ui/mascots/mascot'

export default async function NotFound() {
  const t = await getTranslations('notFound')
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center justify-items-start gap-4 px-5 py-10">
      <Mascot kind="planet" pose="oops" className="w-44" />
      <h1 className="text-(length:--text-heading)">{t('title')}</h1>
      <p>{t('body')}</p>
      <Link className={buttonClass('primary')} href="/">
        {t('action')}
      </Link>
    </main>
  )
}
