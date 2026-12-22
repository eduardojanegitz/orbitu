import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { requirePageUser } from '@/modules/identity/current-user'
import { signedInRecently } from '@/modules/identity/deletion'
import { DeleteAccountForm } from '@/modules/identity/ui/delete-account-form'

export async function generateMetadata() {
  return { title: (await getTranslations('deleteAccount'))('title') }
}

/** Sem mascote nem apelo: o texto diz o que acontece e a pessoa decide. */
export default async function DeleteAccountPage() {
  const user = await requirePageUser({ outdated: true })
  const t = await getTranslations('deleteAccount')
  return (
    <div className="grid max-w-xl gap-6">
      <div>
        <Link className="inline-block py-3" href="/voce/seguranca">
          {t('back')}
        </Link>
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
      </div>
      <p>{t('body')}</p>
      <p>{t('others')}</p>
      <p className="text-muted">{t('backups')}</p>
      <p>
        {t('export')}{' '}
        <a href="/api/account/export" download>
          {t('download')}
        </a>
      </p>
      <DeleteAccountForm
        hasPassword={user.hasPassword}
        recent={!user.hasPassword && signedInRecently(user)}
      />
    </div>
  )
}
