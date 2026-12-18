import { getTranslations } from 'next-intl/server'
import { requirePageUser } from '@/modules/identity/current-user'
import { ProfileForm } from '@/modules/identity/ui/profile-form'
import { BackToYou } from '../back-link'

export async function generateMetadata() {
  return { title: (await getTranslations('you'))('profile') }
}

export default async function ProfilePage() {
  const { name, avatar } = await requirePageUser()
  const t = await getTranslations()
  return (
    <div className="grid max-w-md gap-5">
      <BackToYou />
      <h1 className="text-(length:--text-heading)">{t('you.profile')}</h1>
      <p>{t('profile.body')}</p>
      <ProfileForm name={name} avatar={avatar} />
    </div>
  )
}
