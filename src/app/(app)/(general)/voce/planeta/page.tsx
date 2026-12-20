import { getTranslations } from 'next-intl/server'
import { requirePageUser } from '@/modules/identity/current-user'
import { getAlbum } from '@/modules/planet/planet'
import { PlanetAlbum } from '@/modules/planet/ui/planet-album'
import { BackToYou } from '../back-link'

export async function generateMetadata() {
  return { title: (await getTranslations('planet'))('title') }
}

export default async function PlanetPage() {
  const user = await requirePageUser()
  const [t, album] = await Promise.all([getTranslations('planet'), getAlbum(user.id)])
  return (
    <div className="grid gap-6">
      <BackToYou />
      <h1 className="text-(length:--text-heading)">{t('title')}</h1>
      <PlanetAlbum initial={album} />
    </div>
  )
}
