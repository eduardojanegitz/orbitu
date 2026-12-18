'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { DiscoverIcon, OursIcon, YouIcon } from '@/ui/icons'

const inside = (path: string, root: string) => path === root || path.startsWith(`${root}/`)

/** Fora de uma órbita. */
export function AreaNav() {
  const t = useTranslations('nav')
  const path = usePathname()
  const areas = [
    ['/orbitas', t('orbits')],
    ['/voce', t('you')],
  ] as const
  return (
    <nav aria-label={t('label')} className="flex gap-6">
      {areas.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={inside(path, href) ? 'page' : undefined}
          className="-mb-[3px] border-b-3 border-transparent py-3 font-bold no-underline hover:underline aria-[current=page]:border-accent"
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}

/** A barra aprovada, ao alcance do polegar no celular. O Chat entra quando existir. */
export function OrbitNav({ orbit }: { /** Endereço da órbita. */ orbit: string }) {
  const t = useTranslations('nav')
  const path = usePathname()
  const areas = [
    { href: `${orbit}/descobrir`, label: t('discover'), Icon: DiscoverIcon },
    { href: `${orbit}/nossos`, label: t('ours'), Icon: OursIcon },
    { href: '/voce', label: t('you'), Icon: YouIcon },
  ]
  const here = ['talvez', 'votos'].some((review) => inside(path, `${orbit}/${review}`))
    ? `${orbit}/descobrir`
    : path
  return (
    <nav aria-label={t('label')} className="nav nav-orbit">
      {areas.map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-current={inside(here, href) ? 'page' : undefined}>
          <Icon />
          {label}
        </Link>
      ))}
    </nav>
  )
}
