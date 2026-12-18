import { getTranslations } from 'next-intl/server'
import { requirePageUser } from '@/modules/identity/current-user'
import { CodeForm } from '@/modules/orbits/ui/code-form'
import { Step } from '@/ui/step'
import { BackToOrbits } from '@/modules/orbits/ui/back-to-orbits'

export async function generateMetadata() {
  return { title: (await getTranslations('orbits.code'))('title') }
}

export default async function InviteCodePage() {
  await requirePageUser()
  const t = await getTranslations('orbits.code')
  return (
    <>
      <BackToOrbits />
      <Step title={t('title')}>
        <CodeForm />
      </Step>
    </>
  )
}
