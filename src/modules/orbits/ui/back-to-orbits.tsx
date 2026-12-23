import { getTranslations } from 'next-intl/server'
import { BackLink } from '@/ui/links'

export async function BackToOrbits() {
  const t = await getTranslations('orbits')
  return <BackLink href="/orbitas">{t('back')}</BackLink>
}
