import { getTranslations } from 'next-intl/server'
import { accountFeatures } from '@/modules/identity/auth'
import { RecoverForm } from '@/modules/identity/ui/email-forms'

export async function generateMetadata() {
  return { title: (await getTranslations('account.recover'))('title') }
}

export default function RecoverPage() {
  return <RecoverForm canSend={accountFeatures().email} />
}
