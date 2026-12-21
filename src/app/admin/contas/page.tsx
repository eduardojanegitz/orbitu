import { getTranslations } from 'next-intl/server'
import { requireStaffPage } from '@/modules/staff/access'
import { FindAccount } from '@/modules/staff/ui/moderation-forms'

export async function generateMetadata() {
  return { title: (await getTranslations('staff'))('accounts.title') }
}

/** A busca vai no corpo do pedido: o e-mail nunca entra no endereço da página. */
export default async function AccountsPage() {
  await requireStaffPage('accounts')
  const t = await getTranslations('staff')
  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <h1 className="text-(length:--text-heading)">{t('accounts.title')}</h1>
        <p>{t('accounts.body')}</p>
      </div>
      <FindAccount />
    </div>
  )
}
