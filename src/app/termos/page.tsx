import { getTranslations } from 'next-intl/server'
import { searchable } from '@/platform/search'
import { LegalPage } from '../legal-page'

export async function generateMetadata() {
  return { title: (await getTranslations('terms'))('title'), ...searchable('/termos') }
}

export default function TermsPage() {
  return <LegalPage kind="terms" />
}
