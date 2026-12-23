import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/ui/button'
import { LinkPending } from '@/ui/link-pending'

export function ReportLink({ href, name }: { href: string; name: string }) {
  const t = useTranslations('orbits.report')
  return (
    <Link className={buttonClass()} href={href}>
      {t('open', { name })}
      <LinkPending corner />
    </Link>
  )
}
