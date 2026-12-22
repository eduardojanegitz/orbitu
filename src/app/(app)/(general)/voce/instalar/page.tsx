import { getTranslations } from 'next-intl/server'
import { requirePageUser } from '@/modules/identity/current-user'
import { InstallGuide } from '@/ui/install-guide'
import { BackToYou } from '../back-link'

export async function generateMetadata() {
  return { title: (await getTranslations('install'))('title') }
}

export default async function InstallPage() {
  await requirePageUser()
  const t = await getTranslations('install')
  return (
    <div className="grid max-w-xl justify-items-start gap-6">
      <BackToYou />
      <h1 className="text-(length:--text-heading)">{t('title')}</h1>
      <p>{t('body')}</p>
      <InstallGuide />
      <p className="text-muted">{t('offline')}</p>
    </div>
  )
}
