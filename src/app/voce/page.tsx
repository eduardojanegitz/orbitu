import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { requirePageUser } from '@/modules/identity/current-user'
import { SignOutButton } from '@/modules/identity/ui/sign-out-button'

export async function generateMetadata() {
  return { title: (await getTranslations('you'))('title') }
}

export default async function YouPage() {
  const user = await requirePageUser()
  const t = await getTranslations('you')
  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p className="mt-4 break-words">
          <b>{user.name}</b>
          <br />
          <span className="text-muted">{user.email}</span>
        </p>
      </div>
      <Link
        href="/voce/seguranca"
        className="block border-y-2 border-under py-4 no-underline hover:underline"
      >
        <b>{t('security')}</b>
        <br />
        <span className="text-muted">{t('securityBody')}</span>
      </Link>
      <p>{t('orbits')}</p>
      <SignOutButton />
    </div>
  )
}
