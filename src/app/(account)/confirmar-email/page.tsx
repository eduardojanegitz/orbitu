import { getTranslations } from 'next-intl/server'
import { ConfirmEmailForm } from '@/modules/identity/ui/email-forms'

export async function generateMetadata() {
  return { title: (await getTranslations('account.confirm'))('title') }
}

export default function ConfirmEmailPage() {
  return <ConfirmEmailForm />
}
