import { getTranslations } from 'next-intl/server'
import { requirePageUser } from '@/modules/identity/current-user'
import { NewOrbitForm } from '@/modules/orbits/ui/new-orbit-form'
import { Step } from '@/ui/step'
import { BackToOrbits } from '@/modules/orbits/ui/back-to-orbits'

export async function generateMetadata() {
  return { title: (await getTranslations('orbits.new'))('title') }
}

export default async function NewOrbitPage() {
  await requirePageUser()
  const t = await getTranslations('orbits.new')
  return (
    <>
      <BackToOrbits />
      <Step title={t('title')}>
        <NewOrbitForm />
      </Step>
    </>
  )
}
