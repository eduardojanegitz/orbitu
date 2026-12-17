'use client'

import { useTranslations } from 'next-intl'
import { Button } from '@/ui/button'

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations('error')
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center justify-items-start gap-4 px-5 py-10">
      <h1 className="text-(length:--text-heading)">{t('title')}</h1>
      <p>{t('body')}</p>
      <Button variant="primary" onClick={reset}>
        {t('action')}
      </Button>
    </main>
  )
}
