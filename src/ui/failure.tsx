'use client'

import { useTranslations } from 'next-intl'
import { Notice } from './feedback'

/** A região existe sempre, para o leitor de tela anunciar quando o erro aparece. */
export function Failure({ code }: { code?: string }) {
  const t = useTranslations('errors')
  const known = (code && t.has(code as 'UNEXPECTED') ? code : 'UNEXPECTED') as 'UNEXPECTED'
  return (
    <div role="alert" className="empty:absolute">
      {code && (
        <Notice tone="danger" title={t('title')}>
          {t(known)}
        </Notice>
      )}
    </div>
  )
}
