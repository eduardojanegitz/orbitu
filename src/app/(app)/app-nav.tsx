'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'

// A barra aprovada, com Descobrir, Nossos e Chat, entra quando essas áreas existirem.
const AREAS = [
  ['/orbitas', 'orbits'],
  ['/voce', 'you'],
] as const

export function AppNav() {
  const t = useTranslations('nav')
  const path = usePathname()
  return (
    <nav aria-label={t('label')} className="mt-4 flex gap-6 border-b-3 border-line">
      {AREAS.map(([href, name]) => (
        <Link
          key={href}
          href={href}
          aria-current={path.startsWith(href) ? 'page' : undefined}
          className="-mb-[3px] border-b-3 border-transparent py-3 font-bold no-underline hover:underline aria-[current=page]:border-accent"
        >
          {t(name)}
        </Link>
      ))}
    </nav>
  )
}
