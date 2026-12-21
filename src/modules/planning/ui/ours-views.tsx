import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { LinkPending } from '@/ui/link-pending'

/** Os mesmos matches, em lista ou em céu. */
export function OursViews({ path, view }: { path: string; view: 'list' | 'sky' }) {
  const t = useTranslations('sky')
  const link = (key: typeof view, href: string) => (
    <Link href={href} aria-current={key === view ? 'page' : undefined}>
      {t(`views.${key}`)}
      <LinkPending />
    </Link>
  )
  return (
    <nav className="pills" aria-label={t('views.label')}>
      {link('list', path)}
      {link('sky', `${path}/ceu`)}
    </nav>
  )
}
