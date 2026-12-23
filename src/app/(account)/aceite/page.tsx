import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { getCurrentUser, pendingStep } from '@/modules/identity/current-user'
import { TERMS_VERSION } from '@/modules/identity/rules'
import { AcceptTermsForm } from '@/modules/identity/ui/accept-terms-form'
import { SignOutButton } from '@/modules/identity/ui/sign-out-button'
import { buttonClass } from '@/ui/button'

export async function generateMetadata() {
  return { title: (await getTranslations('account.accept'))('title') }
}

/** Quem não aceita ainda leva os dados ou exclui a conta (ADR 0047). */
export default async function AcceptTermsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/entrar')
  if (pendingStep(user) !== '/aceite') redirect('/continuar')
  const t = await getTranslations('account.accept')
  return (
    <div className="grid gap-8">
      <AcceptTermsForm version={TERMS_VERSION} />
      <section className="grid justify-items-start gap-3 border-t-3 border-line pt-6">
        <h2 className="text-(length:--text-title)">{t('refuseTitle')}</h2>
        <p>{t('refuse')}</p>
        <a className={buttonClass()} href="/api/account/export" download>
          {t('download')}
        </a>
        <Link className={buttonClass('quiet')} href="/voce/seguranca/excluir">
          {t('delete')}
        </Link>
        <SignOutButton />
      </section>
    </div>
  )
}
