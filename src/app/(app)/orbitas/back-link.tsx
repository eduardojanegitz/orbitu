import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

export async function BackToOrbits() {
  const t = await getTranslations('orbits')
  return (
    <Link className="inline-block justify-self-start py-3" href="/orbitas">
      {t('back')}
    </Link>
  )
}
