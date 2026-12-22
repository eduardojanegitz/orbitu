import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { isGoogleOn } from '@/modules/identity/auth'
import { getCurrentUser } from '@/modules/identity/current-user'
import { emailNotice, entryNotice } from '@/modules/identity/entry'
import { SignUpForm } from '@/modules/identity/ui/sign-up-form'

export async function generateMetadata() {
  return { title: (await getTranslations('account.signUp'))('title') }
}

export default async function SignUpPage() {
  if (await getCurrentUser()) redirect('/continuar')
  const [closed, email] = await Promise.all([entryNotice(await headers()), emailNotice()])
  return <SignUpForm google={isGoogleOn()} closed={closed} email={email} />
}
