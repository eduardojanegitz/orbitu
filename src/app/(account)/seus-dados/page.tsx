import { getTranslations } from 'next-intl/server'
import { DataLinkPanel } from '@/modules/identity/ui/data-link-panel'

export async function generateMetadata() {
  return { title: (await getTranslations('account.dataLink'))('title') }
}

export default function DataLinkPage() {
  return <DataLinkPanel />
}
