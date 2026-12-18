import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

export async function BackToYou() {
  const t = await getTranslations('you')
  return (
    <Link className="inline-block justify-self-start py-3" href="/voce">
      {t('back')}
    </Link>
  )
}
