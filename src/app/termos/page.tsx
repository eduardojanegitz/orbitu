import { getTranslations } from 'next-intl/server'
import { LegalPage } from '../legal-page'

export async function generateMetadata() {
  return { title: (await getTranslations('terms'))('title') }
}

export default function TermsPage() {
  return <LegalPage kind="terms" />
}
