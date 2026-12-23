import { getTranslations } from 'next-intl/server'
import { BackLink } from '@/ui/links'

export async function BackToYou() {
  const t = await getTranslations('you')
  return <BackLink href="/voce">{t('back')}</BackLink>
}
