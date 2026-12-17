import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { accountFeatures } from '@/modules/identity/auth'
import { getCurrentUser } from '@/modules/identity/current-user'
import { SignInForm } from '@/modules/identity/ui/sign-in-form'

export async function generateMetadata() {
  return { title: (await getTranslations('account.signIn'))('title') }
}

export default async function SignInPage({ searchParams }: PageProps<'/entrar'>) {
  if (await getCurrentUser()) redirect('/continuar')
  const { error } = await searchParams
  return (
    <SignInForm
      google={accountFeatures().google}
      error={typeof error === 'string' ? error : undefined}
    />
  )
}
