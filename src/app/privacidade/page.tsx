import { getTranslations } from 'next-intl/server'
import { searchable } from '@/platform/search'
import { LegalPage } from '../legal-page'

export async function generateMetadata() {
  return { title: (await getTranslations('privacy'))('title'), ...searchable('/privacidade') }
}

export default function PrivacyPage() {
  return <LegalPage kind="privacy" />
}
