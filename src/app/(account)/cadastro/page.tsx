import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { accountFeatures } from '@/modules/identity/auth'
import { getCurrentUser } from '@/modules/identity/current-user'
import { SignUpForm } from '@/modules/identity/ui/sign-up-form'

export async function generateMetadata() {
  return { title: (await getTranslations('account.signUp'))('title') }
}

export default async function SignUpPage() {
  if (await getCurrentUser()) redirect('/continuar')
  return <SignUpForm {...accountFeatures()} />
}
