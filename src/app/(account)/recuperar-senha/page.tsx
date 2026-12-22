import { getTranslations } from 'next-intl/server'
import { emailNotice } from '@/modules/identity/entry'
import { RecoverForm } from '@/modules/identity/ui/email-forms'

export async function generateMetadata() {
  return { title: (await getTranslations('account.recover'))('title') }
}

export default async function RecoverPage() {
  return <RecoverForm email={await emailNotice()} />
}
