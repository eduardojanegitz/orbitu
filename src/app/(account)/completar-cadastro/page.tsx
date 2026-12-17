import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { getCurrentUser } from '@/modules/identity/current-user'
import { CompleteRegistrationForm } from '@/modules/identity/ui/email-forms'
import { SignOutButton } from '@/modules/identity/ui/sign-out-button'

export async function generateMetadata() {
  return { title: (await getTranslations('account.complete'))('title') }
}

export default async function CompleteRegistrationPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/entrar')
  if (user.registered) redirect('/continuar')
  return (
    <div className="grid gap-8">
      <CompleteRegistrationForm name={user.name} />
      <SignOutButton />
    </div>
  )
}
