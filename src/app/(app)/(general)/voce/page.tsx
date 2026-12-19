import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { requirePageUser } from '@/modules/identity/current-user'
import { SignOutButton } from '@/modules/identity/ui/sign-out-button'
import { Avatar } from '@/ui/avatar'

const AREAS = [
  ['/voce/perfil', 'profile'],
  ['/voce/preferencias', 'preferences'],
  ['/voce/notificacoes', 'notifications'],
  ['/voce/seguranca', 'security'],
  ['/treino', 'training'],
] as const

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
        <div className="mt-4 flex items-center gap-4">
          <Avatar {...user} className="w-16 text-2xl" />
          <p className="min-w-0">
            <b>{user.name}</b>
            <br />
            <span className="text-muted">{user.email}</span>
          </p>
        </div>
      </div>
      <ul className="grid list-none border-y-2 border-under p-0">
        {AREAS.map(([href, area]) => (
          <li key={href} className="border-t-2 border-under first:border-t-0">
            <Link href={href} className="block py-4 no-underline hover:underline">
              <b>{t(area)}</b>
              <br />
              <span className="text-muted">{t(`${area}Body`)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <SignOutButton />
    </div>
  )
}
