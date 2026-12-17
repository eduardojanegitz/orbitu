import { getTranslations } from 'next-intl/server'
import { ResetPasswordForm } from '@/modules/identity/ui/email-forms'

export async function generateMetadata() {
  return { title: (await getTranslations('account.reset'))('title') }
}

export default function ResetPasswordPage() {
  return <ResetPasswordForm />
}
