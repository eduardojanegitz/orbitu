'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useUnread } from '@/modules/chat/ui/use-unread'
import { LinkPending } from '@/ui/link-pending'
import { ChatIcon, DiscoverIcon, OursIcon, YouIcon } from '@/ui/icons'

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
          <LinkPending corner />
        </Link>
      ))}
    </nav>
  )
}

/** A barra aprovada, ao alcance do polegar no celular. */
export function OrbitNav({ orbitId }: { orbitId: string }) {
  const t = useTranslations('nav')
  const path = usePathname()
  const orbit = `/orbitas/${orbitId}`
  const chat = `${orbit}/chat`
  const ours = `${orbit}/nossos`
  const { unread, matches } = useUnread(orbitId, { chat, ours })
  type Area = {
    href: string
    label: string
    Icon: typeof ChatIcon
    count?: number
    news?: 'unread' | 'newMatches'
  }
  const areas: Area[] = [
    { href: `${orbit}/descobrir`, label: t('discover'), Icon: DiscoverIcon },
    { href: ours, label: t('ours'), Icon: OursIcon, count: matches, news: 'newMatches' },
    { href: chat, label: t('chat'), Icon: ChatIcon, count: unread, news: 'unread' },
    { href: '/voce', label: t('you'), Icon: YouIcon },
  ]
  const here = ['explorar', 'talvez', 'votos', 'universos'].some((review) =>
    inside(path, `${orbit}/${review}`),
  )
    ? `${orbit}/descobrir`
    : path
  return (
    <nav aria-label={t('label')} className="nav nav-orbit">
      {areas.map(({ href, label, Icon, count = 0, news = 'unread' }) => (
        <Link key={href} href={href} aria-current={inside(here, href) ? 'page' : undefined}>
          <Icon />
          {label}
          {count > 0 && (
            <span className="count">
              <span aria-hidden="true">{count > 99 ? '99+' : count}</span>
              <span className="sr-only">{t(news, { count })}</span>
            </span>
          )}
          <LinkPending corner />
        </Link>
      ))}
    </nav>
  )
}
