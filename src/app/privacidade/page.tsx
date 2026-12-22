import { getTranslations } from 'next-intl/server'
import { LegalPage } from '../legal-page'

export async function generateMetadata() {
  return { title: (await getTranslations('privacy'))('title') }
}

export default function PrivacyPage() {
  return <LegalPage kind="privacy" />
}
